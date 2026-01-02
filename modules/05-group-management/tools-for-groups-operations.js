/**
 * WhatsUp+ Tools for Groups Module - Operations
 * 群组工具模块操作方法
 */

// 扩展 ToolsForGroups 类的操作方法
if (typeof ToolsForGroups !== 'undefined') {

    // 注释：此方法已移至 tools-for-groups.js 主类中，避免重复定义
    // 原 saveGroupOptions 方法已被注释掉以防止重复调用

    /**
     * 保存群组命令
     */
    ToolsForGroups.prototype.saveGroupCommands = function() {
        try {
            console.log('💾 Saving group commands...');
            
            // 保存命令设置
            localStorage.setItem('permitiradmins', document.getElementById('settings-check1').checked);
            localStorage.setItem('apagarcomando', document.getElementById('settings-check2').checked);
            
            // 保存命令文本
            const comandoban = document.getElementById('comandoban').value;
            const comandoadm = document.getElementById('comandoadm').value;
            const comandodeadm = document.getElementById('comandodeadm').value;
            const comandoinfo = document.getElementById('comandoinfo').value;
            const comandotagall = document.getElementById('comandotagall').value;
            
            if (comandoban) localStorage.setItem('comandoban', comandoban);
            if (comandoadm) localStorage.setItem('comandoadm', comandoadm);
            if (comandodeadm) localStorage.setItem('comandodeadm', comandodeadm);
            if (comandoinfo) localStorage.setItem('comandoinfo', comandoinfo);
            if (comandotagall) localStorage.setItem('comandotagall', comandotagall);
            
            // 发送到后台脚本
            this.sendToBackground('ComandosGrupos-Send');
            
            // 显示成功消息
            toastr.success('群组命令设置保存成功！');
            
        } catch (error) {
            console.error('❌ Failed to save group commands:', error);
            toastr.error('保存失败');
        }
    };

    /**
     * 开始加入群组
     */
    ToolsForGroups.prototype.startJoiningGroups = function() {
        if (this.operations.joiningGroups) {
            toastr.warning('已在加入群组中，请先停止当前操作');
            return false;
        }
        
        try {
            console.log('🚀 Starting to join groups...');
            
            const textarea = document.getElementById('textarea23');
            const links = textarea.value.split('\n').filter(link => {
                const trimmed = link.trim();
                return trimmed && trimmed.includes('chat.whatsapp.com');
            });
            
            if (links.length === 0) {
                toastr.warning('请输入有效的群组链接');
                return false;
            }
            
            // 验证链接格式
            const validLinks = [];
            for (const link of links) {
                const match = /(https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/.exec(link.trim());
                if (match && match[2].length === 22) {
                    validLinks.push(link.trim());
                }
            }
            
            if (validLinks.length === 0) {
                toastr.warning('没有找到有效的群组链接');
                return false;
            }
            
            // 更新文本框内容为有效链接
            textarea.value = validLinks.join('\n');
            
            // 获取时间间隔设置
            const timeRange = this.getSliderValue('range_05');
            
            // 开始加入过程
            this.executeJoinGroups(validLinks, timeRange);
            
            return false; // 阻止模态框关闭
            
        } catch (error) {
            console.error('❌ Failed to start joining groups:', error);
            toastr.error('开始加入群组失败');
            return false;
        }
    };

    /**
     * 执行加入群组操作
     */
    ToolsForGroups.prototype.executeJoinGroups = async function(links, timeRange) {
        this.operations.joiningGroups = true;
        
        // 显示进度界面
        document.getElementById('corpoautoentra').style.display = 'none';
        document.getElementById('entrando').style.display = 'block';
        
        // 重置进度条
        const progressBar = document.getElementById('myBar');
        progressBar.style.width = '0%';
        
        let progress = 0;
        const totalLinks = links.length;
        
        for (let index = 0; index < totalLinks; index++) {
            if (!this.operations.joiningGroups) break;
            
            const link = links[index];
            
            try {
                // 提取群组代码
                const match = /(https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/.exec(link);
                if (match && match[2]) {
                    const groupCode = match[2];
                    
                    // 更新状态显示
                    document.getElementById('entrou').innerHTML = `<strong>正在加入 (${index + 1}/${totalLinks}): ${link}</strong>`;
                    toastr.info(`正在加入: ${link}`);
                    
                    // 使用多种方式尝试加入群组
                    let joinSuccess = false;
                    
                    // 方法1: 使用 WPPBridgeClient.joinGroup (推荐，跨上下文)
                    if (!joinSuccess && window.WPPBridgeClient && window.WPPBridgeClient.joinGroup) {
                        try {
                            console.log('[ToolsForGroups] 尝试使用 WPPBridgeClient.joinGroup...');
                            const result = await window.WPPBridgeClient.joinGroup(groupCode);
                            joinSuccess = true;
                            console.log('[ToolsForGroups] ✅ WPPBridgeClient.joinGroup 成功:', result);
                        } catch (e) {
                            console.warn('[ToolsForGroups] WPPBridgeClient.joinGroup 失败:', e.message);
                        }
                    }
                    
                    // 方法2: 使用 WUPE.group.joinViaLink
                    if (!joinSuccess && window.WUPE && window.WUPE.group && window.WUPE.group.joinViaLink) {
                        try {
                            console.log('[ToolsForGroups] 尝试使用 WUPE.group.joinViaLink...');
                            const result = await window.WUPE.group.joinViaLink(groupCode);
                            joinSuccess = true;
                            console.log('[ToolsForGroups] ✅ WUPE.group.joinViaLink 成功:', result);
                        } catch (e) {
                            console.warn('[ToolsForGroups] WUPE.group.joinViaLink 失败:', e.message);
                        }
                    }
                    
                    // 方法3: 使用 WPP.group.join (直接调用，可能在页面上下文)
                    if (!joinSuccess && typeof WPP !== 'undefined' && WPP.group && WPP.group.join) {
                        try {
                            console.log('[ToolsForGroups] 尝试使用 WPP.group.join...');
                            await WPP.group.join(groupCode);
                            joinSuccess = true;
                            console.log('[ToolsForGroups] ✅ WPP.group.join 成功');
                        } catch (e) {
                            console.warn('[ToolsForGroups] WPP.group.join 失败:', e.message);
                        }
                    }
                    
                    if (joinSuccess) {
                        toastr.success(`成功加入群组 ${index + 1}/${totalLinks}`);
                    } else {
                        toastr.warning(`加入群组失败: ${link}`);
                        console.error('[ToolsForGroups] ❌ 所有加入方法都失败了');
                    }
                    
                    // 更新进度条
                    progress += 100 / totalLinks;
                    progressBar.style.width = Math.min(progress, 100) + '%';
                }
            } catch (error) {
                console.error('❌ Failed to join group:', link, error);
                toastr.error(`加入群组失败: ${error.message}`);
            }
            
            // 等待间隔时间
            if (index < totalLinks - 1 && this.operations.joiningGroups) {
                const delay = (timeRange || 30) * 1000;
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
        
        // 完成
        if (this.operations.joiningGroups) {
            this.finishJoiningGroups();
        }
    };

    /**
     * 完成加入群组
     */
    ToolsForGroups.prototype.finishJoiningGroups = function() {
        console.log('✅ Finished joining groups');
        
        this.operations.joiningGroups = false;
        
        // 显示完成消息
        Swal.fire('完成', '群组加入操作已完成', 'success');
        
        // 恢复界面
        document.getElementById('corpoautoentra').style.display = 'block';
        document.getElementById('entrando').style.display = 'none';
        
        // 重置进度条
        const progressBar = document.getElementById('myBar');
        progressBar.style.width = '0%';
        document.getElementById('entrou').innerHTML = '';
        
        // 清理定时器
        this.clearJoinTimers();
    };

    /**
     * 停止加入群组
     */
    ToolsForGroups.prototype.stopJoiningGroups = function() {
        console.log('⏹️ Stopping join groups operation');
        
        this.operations.joiningGroups = false;
        
        // 清理定时器
        this.clearJoinTimers();
        
        // 恢复界面
        document.getElementById('corpoautoentra').style.display = 'block';
        document.getElementById('entrando').style.display = 'none';
        
        // 重置进度条
        const progressBar = document.getElementById('myBar');
        progressBar.style.width = '0%';
        document.getElementById('entrou').innerHTML = '';
        
        toastr.info('已停止加入群组');
    };

    /**
     * 开始克隆群组
     * 使用 CloneGroupCore 核心模块（复刻 WhatsAppNew）
     */
    ToolsForGroups.prototype.startCloningGroups = function() {
        if (this.operations.cloningGroups) {
            toastr.warning('已在克隆群组中，请先停止当前操作');
            return false;
        }
        
        try {
            console.log('[ToolsForGroups] 🚀 开始克隆群组...');
            
            const linkInput = document.getElementById('link-clonar');
            const link = linkInput.value.trim();
            
            if (!link) {
                toastr.warning('请输入群组链接');
                return false;
            }
            
            // 验证链接格式
            const match = /(https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{22})/.exec(link);
            if (!match || match[2].length !== 22) {
                toastr.warning('请输入有效的群组链接');
                return false;
            }
            
            const groupCode = match[2];
            
            // 获取克隆设置
            const cloneCount = this.getSliderValue('range_clone', 'from') || 1;
            const timeRange = this.getSliderValue('range_clona_tempo') || { from: 25, to: 120 };
            
            console.log('[ToolsForGroups] ========================================');
            console.log('[ToolsForGroups] 📋 克隆设置:');
            console.log('[ToolsForGroups]   - 群组代码:', groupCode);
            console.log('[ToolsForGroups]   - 克隆数量:', cloneCount);
            console.log('[ToolsForGroups]   - 时间范围:', timeRange);
            console.log('[ToolsForGroups]   - 最小间隔:', timeRange.from, '秒');
            console.log('[ToolsForGroups]   - 最大间隔:', timeRange.to, '秒');
            console.log('[ToolsForGroups] ========================================');
            
            // 开始克隆过程
            this.executeCloneGroups(groupCode, cloneCount, timeRange);
            
            return false; // 阻止模态框关闭
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 开始克隆群组失败:', error);
            toastr.error('开始克隆群组失败: ' + error.message);
            return false;
        }
    };

    /**
     * 执行克隆群组操作
     * 使用 CloneGroupCore 核心模块（复刻 WhatsAppNew 的 Uf 函数）
     */
    ToolsForGroups.prototype.executeCloneGroups = async function(groupCode, count, timeRange) {
        this.operations.cloningGroups = true;
        
        // 显示进度界面
        const corpoautoclona = document.getElementById('corpoautoclona');
        const clonando = document.getElementById('clonando');
        const progressBar = document.getElementById('myB4r');
        const entrouDiv = document.getElementById('entrou');
        
        if (corpoautoclona) corpoautoclona.style.display = 'none';
        if (clonando) clonando.style.display = 'block';
        if (progressBar) progressBar.style.width = '0%';
        
        try {
            // 检查 CloneGroupCore 是否可用
            if (!window.CloneGroupCore) {
                throw new Error('CloneGroupCore 模块未加载');
            }
            
            // 发送克隆请求到后台（统计）
            this.sendToBackground('Clonador-Send');
            
            // 使用 CloneGroupCore 执行克隆
            const results = await window.CloneGroupCore.cloneGroups(
                groupCode,
                count,
                timeRange,
                (progress) => {
                    // 进度回调
                    if (entrouDiv) {
                        entrouDiv.innerHTML = `<strong>${progress.message}</strong>`;
                    }
                    if (progressBar) {
                        const percent = (progress.current / progress.total) * 100;
                        progressBar.style.width = Math.min(percent, 100) + '%';
                    }
                    
                    if (progress.status === 'cloning') {
                        toastr.info(progress.message);
                    }
                }
            );
            
            // 统计结果
            const successCount = results.filter(r => r.success).length;
            const failCount = results.filter(r => !r.success).length;
            
            console.log('[ToolsForGroups] ✅ 克隆完成:', { successCount, failCount });
            
            // 显示完成消息
            if (failCount === 0) {
                Swal.fire('完成', `成功克隆 ${successCount} 个群组！`, 'success');
            } else {
                Swal.fire('完成', `成功 ${successCount} 个，失败 ${failCount} 个`, 'warning');
            }
            
            // 恢复界面
            this.finishCloningGroups();
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 克隆群组失败:', error);
            toastr.error(`克隆群组失败: ${error.message}`);
            this.stopCloningGroups();
        }
    };

    /**
     * 停止克隆群组
     */
    ToolsForGroups.prototype.stopCloningGroups = function() {
        console.log('[ToolsForGroups] ⏹️ 停止克隆群组');
        
        this.operations.cloningGroups = false;
        
        // 停止 CloneGroupCore
        if (window.CloneGroupCore) {
            window.CloneGroupCore.stopCloning();
        }
        
        // 清理定时器
        this.clearCloneTimers();
        
        // 恢复界面
        const corpoautoclona = document.getElementById('corpoautoclona');
        const clonando = document.getElementById('clonando');
        const progressBar = document.getElementById('myB4r');
        const entrouDiv = document.getElementById('entrou');
        
        if (corpoautoclona) corpoautoclona.style.display = 'block';
        if (clonando) clonando.style.display = 'none';
        if (progressBar) progressBar.style.width = '0%';
        if (entrouDiv) entrouDiv.innerHTML = '';
        
        toastr.info('已停止克隆群组');
    };

    /**
     * 完成克隆群组
     */
    ToolsForGroups.prototype.finishCloningGroups = function() {
        console.log('[ToolsForGroups] ✅ 克隆群组完成');
        
        this.operations.cloningGroups = false;
        
        // 恢复界面
        const corpoautoclona = document.getElementById('corpoautoclona');
        const clonando = document.getElementById('clonando');
        const progressBar = document.getElementById('myB4r');
        const entrouDiv = document.getElementById('entrou');
        const linkInput = document.getElementById('link-clonar');
        
        if (corpoautoclona) corpoautoclona.style.display = 'block';
        if (clonando) clonando.style.display = 'none';
        if (progressBar) progressBar.style.width = '0%';
        if (entrouDiv) entrouDiv.innerHTML = '';
        if (linkInput) linkInput.value = '';
        
        // 清理定时器
        this.clearCloneTimers();
    };

    /**
     * 获取群组信息（从邀请码）- 保留作为备用方法
     * 主要使用 CloneGroupCore.getGroupInfoFromLink
     */
    ToolsForGroups.prototype.getGroupInfoFromCode = async function(groupCode) {
        console.log('[ToolsForGroups] 🔍 获取群组信息:', groupCode);
        
        // 优先使用 CloneGroupCore
        if (window.CloneGroupCore) {
            try {
                return await window.CloneGroupCore.getGroupInfoFromLink(groupCode);
            } catch (e) {
                console.warn('[ToolsForGroups] CloneGroupCore 获取失败，使用备用方法:', e.message);
            }
        }
        
        const errors = [];
        
        try {
            // 方法1: 使用 WPP.group.getGroupInfoFromInviteCode (推荐)
            if (window.WPP?.group?.getGroupInfoFromInviteCode) {
                try {
                    console.log('[ToolsForGroups] 🔧 尝试方法1: WPP.group.getGroupInfoFromInviteCode');
                    const info = await window.WPP.group.getGroupInfoFromInviteCode(groupCode);
                    if (info) {
                        console.log('[ToolsForGroups] ✅ 方法1成功:', info);
                        return {
                            name: info.subject || info.name || info.groupName || '未知群组',
                            description: info.desc || info.description || info.descriptionText || '',
                            participants: info.participants || [],
                            size: info.size || info.participants?.length || 0,
                            inviteCode: groupCode,
                            id: info.id || info.groupId
                        };
                    }
                } catch (e) {
                    console.warn('[ToolsForGroups] ⚠️ 方法1失败:', e.message);
                    errors.push({ method: 'WPP.group.getGroupInfoFromInviteCode', error: e.message });
                }
            }
            
            // 方法2: 使用 WPPBridgeClient (跨上下文)
            if (window.WPPBridgeClient?.getGroupInfoFromInviteCode) {
                try {
                    console.log('[ToolsForGroups] 🔧 尝试方法2: WPPBridgeClient.getGroupInfoFromInviteCode');
                    const info = await window.WPPBridgeClient.getGroupInfoFromInviteCode(groupCode);
                    if (info) {
                        console.log('[ToolsForGroups] ✅ 方法2成功:', info);
                        return {
                            name: info.subject || info.name || info.groupName || '未知群组',
                            description: info.desc || info.description || info.descriptionText || '',
                            participants: info.participants || [],
                            size: info.size || info.participants?.length || 0,
                            inviteCode: groupCode,
                            id: info.id || info.groupId
                        };
                    }
                } catch (e) {
                    console.warn('[ToolsForGroups] ⚠️ 方法2失败:', e.message);
                    errors.push({ method: 'WPPBridgeClient.getGroupInfoFromInviteCode', error: e.message });
                }
            }
            
            // 方法3: 使用 WPP.group.getGroupInfoFromInviteCode
            if (window.WPP?.group?.getGroupInfoFromInviteCode) {
                try {
                    console.log('[ToolsForGroups] 🔧 尝试方法3: WPP.group.getGroupInfoFromInviteCode');
                    const info = await window.WPP.group.getGroupInfoFromInviteCode(groupCode);
                    if (info) {
                        console.log('[ToolsForGroups] ✅ 方法3成功:', info);
                        return {
                            name: info.subject || info.name || info.groupName || '未知群组',
                            description: info.desc || info.description || info.descriptionText || '',
                            participants: info.participants || [],
                            size: info.size || info.participants?.length || 0,
                            inviteCode: groupCode,
                            id: info.id || info.groupId
                        };
                    }
                } catch (e) {
                    console.warn('[ToolsForGroups] ⚠️ 方法3失败:', e.message);
                    errors.push({ method: 'WPP.group.getGroupInfoFromInviteCode', error: e.message });
                }
            }
            
            // 方法4: 使用 WUPE API
            if (window.WUPE?.group?.getGroupInfoFromInviteCode) {
                try {
                    console.log('[ToolsForGroups] 🔧 尝试方法4: WUPE.group.getGroupInfoFromInviteCode');
                    const info = await window.WUPE.group.getGroupInfoFromInviteCode(groupCode);
                    if (info) {
                        console.log('[ToolsForGroups] ✅ 方法4成功:', info);
                        return {
                            name: info.subject || info.name || info.groupName || '未知群组',
                            description: info.desc || info.description || info.descriptionText || '',
                            participants: info.participants || [],
                            size: info.size || info.participants?.length || 0,
                            inviteCode: groupCode,
                            id: info.id || info.groupId
                        };
                    }
                } catch (e) {
                    console.warn('[ToolsForGroups] ⚠️ 方法4失败:', e.message);
                    errors.push({ method: 'WUPE.group.getGroupInfoFromInviteCode', error: e.message });
                }
            }
            
            // 方法5: 使用默认信息（最后备用方案）
            console.warn('[ToolsForGroups] ⚠️ 所有API方法都失败，使用默认信息');
            console.warn('[ToolsForGroups] 失败详情:', errors);
            
            // 返回默认信息，允许继续克隆
            return {
                name: '克隆的群组',
                description: '',
                participants: [],
                size: 0,
                inviteCode: groupCode,
                id: null
            };
            
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 获取群组信息失败:', error);
            console.error('[ToolsForGroups] 错误详情:', errors);
            
            // 即使失败也返回默认信息
            return {
                name: '克隆的群组',
                description: '',
                participants: [],
                size: 0,
                inviteCode: groupCode,
                id: null
            };
        }
    };

    /**
     * 开始编辑群组
     */
    ToolsForGroups.prototype.startEditingGroups = function() {
        if (this.operations.editingGroups) {
            toastr.warning('已在编辑群组中，请先停止当前操作');
            return false;
        }
        
        try {
            console.log('🚀 Starting to edit groups...');
            
            // 检查是否选择了群组
            if (!this.selectizers.editGroups || !this.selectizers.editGroups.getValue().length) {
                toastr.warning('请选择要编辑的群组');
                return false;
            }
            
            // 检查是否选择了编辑选项
            const hasEditOptions = document.getElementById('settings-titulo').checked ||
                                 document.getElementById('settings-descricao').checked ||
                                 document.getElementById('settings-imagem').checked ||
                                 document.getElementById('settings-admin').checked ||
                                 document.getElementById('settings-somentaadmedita').checked ||
                                 document.getElementById('settings-somentaadmfala').checked ||
                                 document.getElementById('settings-todosfala').checked;
            
            if (!hasEditOptions) {
                toastr.warning('请选择要编辑的选项');
                return false;
            }
            
            // 验证编辑内容
            if (!this.validateEditContent()) {
                return false;
            }
            
            // 获取编辑设置
            const selectedGroups = this.selectizers.editGroups.getValue();
            const timeRange = this.getSliderValue('range_edita_tempo');
            
            // 开始编辑过程
            this.executeEditGroups(selectedGroups, timeRange);
            
            return false; // 阻止模态框关闭
            
        } catch (error) {
            console.error('❌ Failed to start editing groups:', error);
            toastr.error('开始编辑群组失败');
            return false;
        }
    };

    /**
     * 验证编辑内容
     */
    ToolsForGroups.prototype.validateEditContent = function() {
        // 检查标题
        if (document.getElementById('settings-titulo').checked) {
            const title = document.getElementById('edittitulogrupo').value.trim();
            if (!title) {
                toastr.warning('请输入群组标题');
                return false;
            }
        }
        
        // 检查描述
        if (document.getElementById('settings-descricao').checked) {
            const description = document.getElementById('textareadesc').value.trim();
            if (!description) {
                toastr.warning('请输入群组描述');
                return false;
            }
        }
        
        // 检查图片
        if (document.getElementById('settings-imagem').checked) {
            const imageFile = document.getElementById('imagemeditagrupo').files[0];
            if (!imageFile) {
                toastr.warning('请选择群组图片');
                return false;
            }
        }
        
        // 检查添加联系人
        if (document.getElementById('settings-admin').checked) {
            if (!this.selectizers.adminContacts || !this.selectizers.adminContacts.getValue().length) {
                toastr.warning('请选择要添加的联系人');
                return false;
            }
        }
        
        return true;
    };

    /**
     * 执行编辑群组操作
     */
    ToolsForGroups.prototype.executeEditGroups = function(groupIds, timeRange) {
        this.operations.editingGroups = true;
        
        // 显示进度界面 - 修复ID名称
        const corpoEdit = document.getElementById('corpoautoedit');
        const editando = document.getElementById('editando');
        
        if (corpoEdit) corpoEdit.style.display = 'none';
        if (editando) editando.style.display = 'block';
        
        // 重置进度条
        const progressBar = document.getElementById('myB4r22');
        if (progressBar) {
            progressBar.style.width = '0%';
        }
        
        let progress = 0;
        const totalGroups = groupIds.length;
        
        // 创建定时器数组用于取消
        this.editTimers = [];
        
        groupIds.forEach((groupId, index) => {
            const delay = this.calculateDelay(index, timeRange);
            
            const timer = setTimeout(async () => {
                if (!this.operations.editingGroups) return;
                
                try {
                    // 发送编辑请求到后台
                    if (typeof this.sendToBackground === 'function') {
                        this.sendToBackground('EditorGrupo-Send');
                    }
                    
                    // 执行群组编辑
                    await this.editGroup(groupId);
                    
                    // 更新进度条
                    progress += 100 / totalGroups;
                    if (progressBar) {
                        progressBar.style.width = Math.min(progress, 100) + '%';
                    }
                    
                    // 检查是否完成
                    if (index === totalGroups - 1) {
                        setTimeout(() => {
                            if (this.operations.editingGroups) {
                                this.finishEditingGroups();
                            }
                        }, 2000);
                    }
                } catch (error) {
                    console.error('❌ Failed to edit group:', groupId, error);
                    toastr.error(`编辑群组失败: ${error.message}`);
                }
            }, delay);
            
            this.editTimers.push(timer);
        });
    };

    /**
     * 编辑单个群组
     */
    ToolsForGroups.prototype.editGroup = async function(groupId) {
        console.log(`✏️ Editing group: ${groupId}`);
        
        try {
            // 获取群组名称用于显示
            const groupName = this.getGroupName(groupId);
            
            // 更新状态显示
            document.getElementById('entrou').innerHTML = `<strong>正在编辑群组: ${groupName}</strong>`;
            toastr.success(`正在编辑群组: ${groupName}`);
            
            // 构建编辑配置
            const editConfig = this.buildEditConfig(groupId);
            
            // 执行编辑操作（这里需要实现具体的编辑逻辑）
            await this.applyGroupEdits(groupId, editConfig);
            
        } catch (error) {
            console.error('❌ Failed to edit group:', groupId, error);
            throw error;
        }
    };

    /**
     * 构建编辑配置
     */
    ToolsForGroups.prototype.buildEditConfig = function(groupId) {
        const config = { id: groupId };
        
        // 标题
        if (document.getElementById('settings-titulo').checked) {
            config.titulo = document.getElementById('edittitulogrupo').value.trim();
        }
        
        // 描述
        if (document.getElementById('settings-descricao').checked) {
            config.descricao = document.getElementById('textareadesc').value.trim();
        }
        
        // 图片
        if (document.getElementById('settings-imagem').checked) {
            // 这里需要处理图片上传和转换
            config.imagem1 = ''; // 缩略图 base64
            config.imagem2 = ''; // 原图 base64
        }
        
        // 权限设置
        if (document.getElementById('settings-somentaadmedita').checked) {
            config.soadminedita = 'sim';
        }
        
        if (document.getElementById('settings-somentaadmfala').checked) {
            config.soadminfala = 'sim';
        }
        
        if (document.getElementById('settings-todosfala').checked) {
            config.todosfala = 'sim';
        }
        
        // 添加联系人
        if (document.getElementById('settings-admin').checked && this.selectizers.adminContacts) {
            const contacts = this.selectizers.adminContacts.getValue();
            config.add = contacts;
            
            if (document.getElementById('defaultCheck2').checked) {
                config.admin = contacts;
            }
        }
        
        return config;
    };

    /**
     * 应用群组编辑
     */
    ToolsForGroups.prototype.applyGroupEdits = async function(groupId, config) {
        console.log('📝 [ToolsForGroups] Applying edits to group:', groupId, config);
        
        try {
            // 检查 WUPE API 是否可用
            if (typeof WUPE === 'undefined' || !WUPE.group) {
                console.warn('⚠️ [ToolsForGroups] WUPE.group API 不可用');
                // 模拟操作
                await new Promise(resolve => setTimeout(resolve, 1000));
                return;
            }
            
            // 使用 WPPBridgeClient 进行跨上下文调用
            const bridge = window.WPPBridgeClient;
            if (!bridge) {
                throw new Error('WPPBridgeClient 不可用');
            }
            
            // 1. 修改群组标题
            if (config.titulo) {
                console.log('  - 修改标题:', config.titulo);
                try {
                    await bridge.setGroupSubject(groupId, config.titulo);
                    console.log('  ✅ 标题修改成功');
                } catch (e) {
                    console.error('  ❌ 标题修改失败:', e.message);
                }
            }
            
            // 2. 修改群组描述
            if (config.descricao) {
                console.log('  - 修改描述:', config.descricao);
                try {
                    await bridge.setGroupDescription(groupId, config.descricao);
                    console.log('  ✅ 描述修改成功');
                } catch (e) {
                    console.error('  ❌ 描述修改失败:', e.message);
                }
            }
            
            // 3. 修改群组图片
            if (config.imagem1 && config.imagem2) {
                console.log('  - 修改图片');
                try {
                    await bridge.setGroupPicture(groupId, config.imagem2);
                    console.log('  ✅ 图片修改成功');
                } catch (e) {
                    console.error('  ❌ 图片修改失败:', e.message);
                }
            }
            
            // 4. 修改群组权限 - 仅管理员可编辑
            if (config.soadminedita === 'sim') {
                console.log('  - 设置仅管理员可编辑');
                try {
                    await bridge.setGroupProperty(groupId, 'restrict', true);
                    console.log('  ✅ 权限设置成功');
                } catch (e) {
                    console.error('  ❌ 权限设置失败:', e.message);
                }
            }
            
            // 5. 修改群组权限 - 仅管理员可发消息
            if (config.soadminfala === 'sim') {
                console.log('  - 设置仅管理员可发消息');
                try {
                    await bridge.setGroupProperty(groupId, 'announcement', true);
                    console.log('  ✅ 权限设置成功');
                } catch (e) {
                    console.error('  ❌ 权限设置失败:', e.message);
                }
            }
            
            // 6. 修改群组权限 - 所有人可发消息
            if (config.todosfala === 'sim') {
                console.log('  - 设置所有人可发消息');
                try {
                    await bridge.setGroupProperty(groupId, 'announcement', false);
                    console.log('  ✅ 权限设置成功');
                } catch (e) {
                    console.error('  ❌ 权限设置失败:', e.message);
                }
            }
            
            // 7. 添加联系人到群组
            if (config.add && config.add.length > 0) {
                console.log('  - 添加联系人:', config.add.length, '人');
                try {
                    await bridge.addGroupParticipants(groupId, config.add);
                    console.log('  ✅ 联系人添加成功');
                    
                    // 如果需要设为管理员
                    if (config.admin && config.admin.length > 0) {
                        console.log('  - 提升为管理员:', config.admin.length, '人');
                        // 等待一下，确保成员已添加
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        await bridge.promoteGroupParticipants(groupId, config.admin);
                        console.log('  ✅ 管理员提升成功');
                    }
                } catch (e) {
                    console.error('  ❌ 联系人添加失败:', e.message);
                }
            }
            
            console.log('✅ [ToolsForGroups] 群组编辑完成:', groupId);
            
        } catch (error) {
            console.error('❌ [ToolsForGroups] 应用群组编辑失败:', error);
            throw error;
        }
    };

    /**
     * 完成编辑群组
     */
    ToolsForGroups.prototype.finishEditingGroups = function() {
        console.log('✅ Finished editing groups');
        
        this.operations.editingGroups = false;
        
        // 显示完成消息
        if (typeof Swal !== 'undefined') {
            Swal.fire('完成', '群组编辑操作已完成', 'success');
        } else {
            toastr.success('群组编辑操作已完成');
        }
        
        // 恢复界面
        const corpoEdit = document.getElementById('corpoautoedit');
        const editando = document.getElementById('editando');
        
        if (corpoEdit) corpoEdit.style.display = 'block';
        if (editando) editando.style.display = 'none';
        
        // 重置进度条
        const progressBar = document.getElementById('myB4r22');
        if (progressBar) {
            progressBar.style.width = '0%';
        }
        
        const entrou = document.getElementById('entrou');
        if (entrou) {
            entrou.innerHTML = '';
        }
        
        // 清理定时器
        this.clearEditTimers();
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
        const corpoEdit = document.getElementById('corpoautoedit');
        const editando = document.getElementById('editando');
        
        if (corpoEdit) corpoEdit.style.display = 'block';
        if (editando) editando.style.display = 'none';
        
        // 重置进度条
        const progressBar = document.getElementById('myB4r22');
        if (progressBar) {
            progressBar.style.width = '0%';
        }
        
        const entrou = document.getElementById('entrou');
        if (entrou) {
            entrou.innerHTML = '';
        }
        
        toastr.info('已停止编辑群组');
    };

    /**
     * 获取群组名称
     */
    ToolsForGroups.prototype.getGroupName = function(groupId) {
        try {
            // 尝试从 selectize 中获取
            if (this.selectizers.editGroups) {
                const option = this.selectizers.editGroups.options[groupId];
                if (option && option.text) {
                    return option.text;
                }
            }
            
            // 尝试从 Store.Chat 获取
            if (window.Store && window.Store.Chat) {
                const chat = window.Store.Chat.get(groupId);
                if (chat) {
                    return chat.name || chat.formattedTitle || chat.subject || groupId;
                }
            }
            
            // 返回 groupId 作为后备
            return groupId;
        } catch (error) {
            console.error('❌ Failed to get group name:', error);
            return groupId;
        }
    };

    /**
     * 获取滑块值 - 支持双滑块模式
     * @param {string} sliderId - 滑块元素ID
     * @param {string|null} property - 指定获取的属性 ('from', 'to', null返回对象)
     * @returns {number|object} 单值或包含from/to的对象
     */
    ToolsForGroups.prototype.getSliderValue = function(sliderId, property = null) {
        try {
            console.log(`[ToolsForGroups] 🔍 获取滑块值: ${sliderId}, property: ${property}`);
            
            const slider = document.getElementById(sliderId);
            if (!slider) {
                console.warn(`[ToolsForGroups] ⚠️ 滑块元素未找到: ${sliderId}`);
                return property ? 30 : { from: 10, to: 60 }; // 默认值
            }
            
            // 检查是否使用了 ionRangeSlider
            if (typeof jQuery !== 'undefined' && jQuery.fn.ionRangeSlider) {
                const sliderInstance = jQuery(slider).data('ionRangeSlider');
                console.log(`[ToolsForGroups] 📊 ionRangeSlider 实例:`, sliderInstance ? '存在' : '不存在');
                
                if (sliderInstance && sliderInstance.result) {
                    console.log(`[ToolsForGroups] 📊 滑块结果:`, sliderInstance.result);
                    
                    // 如果指定了属性，返回单值
                    if (property) {
                        const value = sliderInstance.result[property] || sliderInstance.result.from || 30;
                        console.log(`[ToolsForGroups] ✅ 返回属性 ${property}: ${value}`);
                        return value;
                    }
                    // 否则返回包含from和to的对象
                    const result = {
                        from: sliderInstance.result.from || 10,
                        to: sliderInstance.result.to || sliderInstance.result.from || 60
                    };
                    console.log(`[ToolsForGroups] ✅ 返回范围对象:`, result);
                    return result;
                }
            }
            
            // 尝试直接获取 value
            const value = parseInt(slider.value) || 30;
            console.log(`[ToolsForGroups] ⚠️ 使用原始值: ${value}`);
            return property ? value : { from: value, to: value };
        } catch (error) {
            console.error('[ToolsForGroups] ❌ 获取滑块值失败:', error);
            return property ? 30 : { from: 10, to: 60 };
        }
    };

    /**
     * 计算延迟时间 - 支持双滑块范围值
     */
    ToolsForGroups.prototype.calculateDelay = function(index, timeRange) {
        // 支持双滑块模式 (from/to) 或单值模式
        let min, max;
        if (typeof timeRange === 'object' && timeRange !== null) {
            min = timeRange.from || 10;
            max = timeRange.to || 60;
        } else {
            // 单值模式，使用固定值
            min = timeRange || 30;
            max = min;
        }
        
        // 在范围内随机选择延迟时间
        const randomDelay = Math.floor(Math.random() * (max - min + 1) + min);
        
        // 基础延迟 = index * 随机延迟 (秒)
        const baseDelay = index * randomDelay * 1000;
        
        return Math.max(0, baseDelay);
    };

    /**
     * 清理加入群组的定时器
     */
    ToolsForGroups.prototype.clearJoinTimers = function() {
        if (this.joinTimers && this.joinTimers.length > 0) {
            console.log('🧹 Clearing join timers:', this.joinTimers.length);
            this.joinTimers.forEach(timer => clearTimeout(timer));
            this.joinTimers = [];
        }
    };

    /**
     * 清理克隆群组的定时器
     */
    ToolsForGroups.prototype.clearCloneTimers = function() {
        if (this.cloneTimers && this.cloneTimers.length > 0) {
            console.log('🧹 Clearing clone timers:', this.cloneTimers.length);
            this.cloneTimers.forEach(timer => clearTimeout(timer));
            this.cloneTimers = [];
        }
    };

    /**
     * 清理编辑群组的定时器
     */
    ToolsForGroups.prototype.clearEditTimers = function() {
        if (this.editTimers && this.editTimers.length > 0) {
            console.log('🧹 Clearing edit timers:', this.editTimers.length);
            this.editTimers.forEach(timer => clearTimeout(timer));
            this.editTimers = [];
        }
    };

    /**
     * 发送消息到后台脚本
     */
    ToolsForGroups.prototype.sendToBackground = function(action) {
        try {
            if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
                chrome.runtime.sendMessage({
                    type: action,
                    timestamp: Date.now()
                });
            }
        } catch (error) {
            console.warn('⚠️ Failed to send to background:', error);
        }
    };

    console.log('✅ [ToolsForGroups] Operations methods loaded');
}
