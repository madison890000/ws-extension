/**
 * WhatsUp+ Export Group Members Module
 * 群组成员导出功能模块 - 使用 WA-JS API
 * 
 * 功能：
 * - 通过群组ID获取成员列表
 * - 导出当前成员
 * - 导出过去的成员（已离开的）
 * - 支持导出为 Excel/CSV/JSON 格式
 * - 支持批量导出多个群组
 */

class GroupMemberExporter {
    constructor() {
        this.isInitialized = false;
        this.XLSX = null;
        
        // 多语言支持
        this.locales = {
            en: {
                title: "Export Group Members",
                subtitle: "Export group participants to Excel/CSV",
                selectGroups: "Select Groups",
                selectGroupsPlaceholder: "Choose groups to export...",
                exportOptions: "Export Options",
                includeCurrentMembers: "Include current members",
                includePastMembers: "Include past members (left)",
                includeAdminStatus: "Include admin status",
                includePhoneNumbers: "Include phone numbers",
                exportFormat: "Export Format",
                exportButton: "Export",
                close: "Close",
                exporting: "Exporting members...",
                exportSuccess: "Members exported successfully!",
                exportFailed: "Export failed",
                noGroupsSelected: "Please select at least one group",
                loadingGroups: "Loading groups...",
                noGroupsFound: "No groups found",
                totalMembers: "Total members",
                currentMembers: "Current members",
                pastMembers: "Past members",
                groupName: "Group Name",
                groupId: "Group ID",
                memberId: "Member ID",
                phoneNumber: "Phone Number",
                memberName: "Member Name",
                isAdmin: "Is Admin",
                isSuperAdmin: "Is Super Admin",
                status: "Status",
                statusCurrent: "Current",
                statusLeft: "Left",
                processing: "Processing group",
                of: "of"
            },
            zh_CN: {
                title: "导出群组成员",
                subtitle: "将群组参与者导出到 Excel/CSV",
                selectGroups: "选择群组",
                selectGroupsPlaceholder: "选择要导出的群组...",
                exportOptions: "导出选项",
                includeCurrentMembers: "包含当前成员",
                includePastMembers: "包含过去的成员（已离开）",
                includeAdminStatus: "包含管理员状态",
                includePhoneNumbers: "包含电话号码",
                exportFormat: "导出格式",
                exportButton: "导出",
                close: "关闭",
                exporting: "正在导出成员...",
                exportSuccess: "成员导出成功！",
                exportFailed: "导出失败",
                noGroupsSelected: "请至少选择一个群组",
                loadingGroups: "加载群组中...",
                noGroupsFound: "未找到群组",
                totalMembers: "总成员数",
                currentMembers: "当前成员",
                pastMembers: "过去的成员",
                groupName: "群组名称",
                groupId: "群组ID",
                memberId: "成员ID",
                phoneNumber: "电话号码",
                memberName: "成员名称",
                isAdmin: "是否管理员",
                isSuperAdmin: "是否超级管理员",
                status: "状态",
                statusCurrent: "当前成员",
                statusLeft: "已离开",
                processing: "正在处理群组",
                of: "/"
            },
            pt: {
                title: "Exportar Membros do Grupo",
                subtitle: "Exporte participantes do grupo para Excel/CSV",
                selectGroups: "Selecionar Grupos",
                selectGroupsPlaceholder: "Escolha grupos para exportar...",
                exportOptions: "Opções de Exportação",
                includeCurrentMembers: "Incluir membros atuais",
                includePastMembers: "Incluir ex-membros (saíram)",
                includeAdminStatus: "Incluir status de admin",
                includePhoneNumbers: "Incluir números de telefone",
                exportFormat: "Formato de Exportação",
                exportButton: "Exportar",
                close: "Fechar",
                exporting: "Exportando membros...",
                exportSuccess: "Membros exportados com sucesso!",
                exportFailed: "Falha na exportação",
                noGroupsSelected: "Selecione pelo menos um grupo",
                loadingGroups: "Carregando grupos...",
                noGroupsFound: "Nenhum grupo encontrado",
                totalMembers: "Total de membros",
                currentMembers: "Membros atuais",
                pastMembers: "Ex-membros",
                groupName: "Nome do Grupo",
                groupId: "ID do Grupo",
                memberId: "ID do Membro",
                phoneNumber: "Número de Telefone",
                memberName: "Nome do Membro",
                isAdmin: "É Admin",
                isSuperAdmin: "É Super Admin",
                status: "Status",
                statusCurrent: "Atual",
                statusLeft: "Saiu",
                processing: "Processando grupo",
                of: "de"
            },
            es: {
                title: "Exportar Miembros del Grupo",
                subtitle: "Exportar participantes del grupo a Excel/CSV",
                selectGroups: "Seleccionar Grupos",
                selectGroupsPlaceholder: "Elige grupos para exportar...",
                exportOptions: "Opciones de Exportación",
                includeCurrentMembers: "Incluir miembros actuales",
                includePastMembers: "Incluir ex-miembros (salieron)",
                includeAdminStatus: "Incluir estado de admin",
                includePhoneNumbers: "Incluir números de teléfono",
                exportFormat: "Formato de Exportación",
                exportButton: "Exportar",
                close: "Cerrar",
                exporting: "Exportando miembros...",
                exportSuccess: "¡Miembros exportados con éxito!",
                exportFailed: "Error al exportar",
                noGroupsSelected: "Seleccione al menos un grupo",
                loadingGroups: "Cargando grupos...",
                noGroupsFound: "No se encontraron grupos",
                totalMembers: "Total de miembros",
                currentMembers: "Miembros actuales",
                pastMembers: "Ex-miembros",
                groupName: "Nombre del Grupo",
                groupId: "ID del Grupo",
                memberId: "ID del Miembro",
                phoneNumber: "Número de Teléfono",
                memberName: "Nombre del Miembro",
                isAdmin: "Es Admin",
                isSuperAdmin: "Es Super Admin",
                status: "Estado",
                statusCurrent: "Actual",
                statusLeft: "Salió",
                processing: "Procesando grupo",
                of: "de"
            },
            fr: {
                title: "Exporter les Membres du Groupe",
                subtitle: "Exporter les participants du groupe vers Excel/CSV",
                selectGroups: "Sélectionner les Groupes",
                selectGroupsPlaceholder: "Choisissez les groupes à exporter...",
                exportOptions: "Options d'Exportation",
                includeCurrentMembers: "Inclure les membres actuels",
                includePastMembers: "Inclure les anciens membres (partis)",
                includeAdminStatus: "Inclure le statut admin",
                includePhoneNumbers: "Inclure les numéros de téléphone",
                exportFormat: "Format d'Exportation",
                exportButton: "Exporter",
                close: "Fermer",
                exporting: "Exportation des membres...",
                exportSuccess: "Membres exportés avec succès !",
                exportFailed: "Échec de l'exportation",
                noGroupsSelected: "Veuillez sélectionner au moins un groupe",
                loadingGroups: "Chargement des groupes...",
                noGroupsFound: "Aucun groupe trouvé",
                totalMembers: "Total des membres",
                currentMembers: "Membres actuels",
                pastMembers: "Anciens membres",
                groupName: "Nom du Groupe",
                groupId: "ID du Groupe",
                memberId: "ID du Membre",
                phoneNumber: "Numéro de Téléphone",
                memberName: "Nom du Membre",
                isAdmin: "Est Admin",
                isSuperAdmin: "Est Super Admin",
                status: "Statut",
                statusCurrent: "Actuel",
                statusLeft: "Parti",
                processing: "Traitement du groupe",
                of: "sur"
            }
        };
        
        this.currentLanguage = this.detectLanguage();
    }
    
    /**
     * 检测当前语言
     */
    detectLanguage() {
        try {
            if (typeof window.getCurrentLanguage === 'function') {
                return window.getCurrentLanguage();
            }
            const browserLang = navigator.language.toLowerCase();
            if (browserLang.startsWith('zh')) return 'zh_CN';
            const lang = browserLang.split(/[^a-z]/)[0];
            return ['en', 'pt', 'es', 'fr'].includes(lang) ? lang : 'en';
        } catch (error) {
            return 'en';
        }
    }
    
    /**
     * 获取翻译文本
     */
    getText(key) {
        return this.locales[this.currentLanguage]?.[key] || this.locales.en[key] || key;
    }

    /**
     * 确保 WA-JS 已加载
     */
    async ensureWaJs() {
        if (typeof WPP !== 'undefined' && WPP.group && WPP.isReady) {
            return true;
        }
        
        // 尝试使用 WaJsLoader 加载
        if (window.WaJsLoader && typeof window.WaJsLoader.load === 'function') {
            try {
                await window.WaJsLoader.load();
                return typeof WPP !== 'undefined' && WPP.group;
            } catch (error) {
                console.error('[GroupMemberExporter] WA-JS 加载失败:', error);
                return false;
            }
        }
        
        return false;
    }
    
    /**
     * 加载 XLSX 库
     */
    async loadXLSX() {
        if (this.XLSX) return this.XLSX;
        
        try {
            // 尝试从 window.require 加载
            if (typeof window.require === 'function') {
                this.XLSX = window.require('xlsx');
                if (this.XLSX) return this.XLSX;
            }
            
            // 尝试从全局 XLSX 获取
            if (typeof XLSX !== 'undefined') {
                this.XLSX = XLSX;
                return this.XLSX;
            }
            
            console.error('[GroupMemberExporter] XLSX 库未找到');
            return null;
        } catch (error) {
            console.error('[GroupMemberExporter] 加载 XLSX 失败:', error);
            return null;
        }
    }
    
    /**
     * 获取所有群组列表
     */
    async getAllGroups() {
        try {
            const waJsReady = await this.ensureWaJs();
            if (!waJsReady) {
                throw new Error('WA-JS 未就绪');
            }
            
            const groups = await WPP.group.getAllGroups();
            console.log(`[GroupMemberExporter] 获取到 ${groups.length} 个群组`);
            
            return groups.map(group => ({
                id: group.id?._serialized || group.id,
                name: group.name || group.subject || group.formattedTitle || '未命名群组'
            }));
        } catch (error) {
            console.error('[GroupMemberExporter] 获取群组列表失败:', error);
            return [];
        }
    }
    
    /**
     * 获取群组当前成员（使用多重降级方案）
     */
    async getGroupParticipants(groupId) {
        console.log(`[GroupMemberExporter] 🔍 获取群组成员: ${groupId}`);

        // 方法1: 使用 Store.GroupMetadata（最可靠，优先使用）
        if (window.Store && window.Store.GroupMetadata) {
            try {
                console.log('[GroupMemberExporter] 📊 尝试方法1: Store.GroupMetadata');
                const groupMetadata = await window.Store.GroupMetadata.find(groupId);

                if (groupMetadata && groupMetadata.participants) {
                    const participants = groupMetadata.participants.getModelsArray
                        ? groupMetadata.participants.getModelsArray()
                        : groupMetadata.participants;

                    const result = participants.map(p => ({
                        id: p.id?._serialized || p.id,
                        phone: this.extractPhoneFromParticipant(p),
                        name: p.contact?.name || p.contact?.pushname || p.contact?.verifiedName || '',
                        isAdmin: p.isAdmin || false,
                        isSuperAdmin: p.isSuperAdmin || false,
                        status: 'current'
                    }));

                    console.log(`[GroupMemberExporter] ✅ 方法1成功: 获取到 ${result.length} 个成员`);
                    return result;
                }
            } catch (error) {
                console.warn('[GroupMemberExporter] ⚠️ 方法1失败:', error.message);
            }
        }

        // 方法2: 使用 Chat.groupMetadata（备用）
        if (window.Store && window.Store.Chat) {
            try {
                console.log('[GroupMemberExporter] 📊 尝试方法2: Chat.groupMetadata');
                const chat = await window.Store.Chat.find(groupId);

                if (chat && chat.groupMetadata && chat.groupMetadata.participants) {
                    const participants = chat.groupMetadata.participants.getModelsArray
                        ? chat.groupMetadata.participants.getModelsArray()
                        : chat.groupMetadata.participants;

                    const result = participants.map(p => ({
                        id: p.id?._serialized || p.id,
                        phone: this.extractPhoneFromParticipant(p),
                        name: p.contact?.name || p.contact?.pushname || '',
                        isAdmin: p.isAdmin || false,
                        isSuperAdmin: p.isSuperAdmin || false,
                        status: 'current'
                    }));

                    console.log(`[GroupMemberExporter] ✅ 方法2成功: 获取到 ${result.length} 个成员`);
                    return result;
                }
            } catch (error) {
                console.warn('[GroupMemberExporter] ⚠️ 方法2失败:', error.message);
            }
        }

        // 方法3: 使用 WA-JS API（最后备用）
        try {
            console.log('[GroupMemberExporter] 📊 尝试方法3: WPP.group.getParticipants');
            const participants = await WPP.group.getParticipants(groupId);

            const result = participants.map(p => ({
                id: p.id?._serialized || p.id?.user || p.id,
                phone: this.extractPhoneFromParticipant(p),
                name: p.contact?.name || p.contact?.pushname || p.contact?.verifiedName || '',
                isAdmin: p.isAdmin || false,
                isSuperAdmin: p.isSuperAdmin || false,
                status: 'current'
            }));

            console.log(`[GroupMemberExporter] ✅ 方法3成功: 获取到 ${result.length} 个成员`);
            return result;
        } catch (error) {
            console.error(`[GroupMemberExporter] ❌ 所有方法都失败了:`, error);
            return [];
        }
    }
    
    /**
     * 获取群组过去的成员（已离开）
     */
    async getPastParticipants(groupId) {
        console.log(`[GroupMemberExporter] 🔍 获取群组过去成员: ${groupId}`);

        // 方法1: 使用 WA-JS API
        try {
            console.log('[GroupMemberExporter] 📊 尝试获取过去成员: WPP.group.getPastParticipants');
            const pastParticipants = await WPP.group.getPastParticipants(groupId);

            const result = pastParticipants.map(p => ({
                id: p.id?._serialized || p.id?.user || p.id,
                phone: this.extractPhoneFromParticipant(p),
                name: '',
                isAdmin: false,
                isSuperAdmin: false,
                status: 'left',
                leftAt: p.leaveTs || null
            }));

            console.log(`[GroupMemberExporter] ✅ 获取到 ${result.length} 个过去成员`);
            return result;
        } catch (error) {
            console.error(`[GroupMemberExporter] ❌ 获取群组 ${groupId} 过去成员失败:`, error);
            return [];
        }
    }

    /**
     * 从参与者对象中提取电话号码（多重策略，支持 LID 转换）
     * @param {Object} participant - 参与者对象
     * @returns {string} 电话号码
     */
    extractPhoneFromParticipant(participant) {
        if (!participant) {
            console.log('[GroupMemberExporter] ⚠️ participant 为空');
            return '';
        }

        // 📊 打印完整的 participant 对象结构（仅前3个成员）
        console.log('[GroupMemberExporter] 📊 开始提取电话号码，participant 结构:', {
            id: participant.id,
            'id._serialized': participant.id?._serialized,
            'id.user': participant.id?.user,
            'id.server': participant.id?.server,
            contact: participant.contact ? {
                id: participant.contact.id,
                name: participant.contact.name
            } : null
        });

        // 🔑 关键策略：检查是否是 LID，如果是则转换为真实电话号码
        try {
            const serializedId = participant.id?._serialized || participant.id;
            console.log('[GroupMemberExporter] 🔍 serializedId:', serializedId);

            if (serializedId && typeof serializedId === 'string') {
                const parts = serializedId.split('@');
                const server = parts[1];
                console.log('[GroupMemberExporter] 🔍 server 类型:', server);

                // 如果是 LID，使用 WAWebApiContact.getPhoneNumber 转换
                if (server === 'lid') {
                    console.log('[GroupMemberExporter] 🔄 检测到 LID，尝试转换:', serializedId);

                    try {
                        const WAWebApiContact = window.require('WAWebApiContact');
                        const WAWebWidFactory = window.require('WAWebWidFactory');

                        const wid = WAWebWidFactory.createWid(serializedId);
                        console.log('[GroupMemberExporter] 🔄 创建 wid:', wid);

                        const phoneNumber = WAWebApiContact.getPhoneNumber(wid);
                        console.log('[GroupMemberExporter] 🔄 获取到 phoneNumber:', phoneNumber);

                        if (phoneNumber && phoneNumber.user) {
                            console.log('[GroupMemberExporter] ✅ LID 转换成功:', phoneNumber.user);
                            return phoneNumber.user;
                        } else {
                            console.warn('[GroupMemberExporter] ⚠️ phoneNumber.user 为空');
                        }
                    } catch (lidError) {
                        console.warn('[GroupMemberExporter] ⚠️ LID 转换失败:', lidError.message, lidError);
                    }
                } else {
                    console.log('[GroupMemberExporter] ℹ️ 不是 LID，server 类型为:', server);
                }
            }
        } catch (error) {
            console.warn('[GroupMemberExporter] ⚠️ LID 检查失败:', error.message, error);
        }

        // 策略1: 尝试从 id.user 获取（过滤掉 LID）
        if (participant.id && participant.id.user) {
            const user = participant.id.user;
            console.log('[GroupMemberExporter] 🔍 策略1 - id.user:', user);
            // 只接受纯数字的电话号码，过滤掉 LID（通常包含特殊字符）
            if (/^\d+$/.test(user)) {
                console.log('[GroupMemberExporter] ✅ 策略1成功，返回纯数字:', user);
                return user;
            } else {
                console.log('[GroupMemberExporter] ⚠️ 策略1失败，id.user 不是纯数字:', user);
            }
        }

        // 策略2: 尝试从 id._serialized 提取
        if (participant.id && participant.id._serialized) {
            const serialized = participant.id._serialized;
            console.log('[GroupMemberExporter] 🔍 策略2 - id._serialized:', serialized);
            // 匹配格式: 5511999999999@c.us
            const match = serialized.match(/^(\d+)@c\.us$/);
            if (match && match[1]) {
                console.log('[GroupMemberExporter] ✅ 策略2成功，提取到:', match[1]);
                return match[1];
            } else {
                console.log('[GroupMemberExporter] ⚠️ 策略2失败，无法匹配 @c.us 格式');
            }
        }

        // 策略3: 尝试从 contact.id 获取
        if (participant.contact && participant.contact.id) {
            const contactId = participant.contact.id._serialized || participant.contact.id;
            console.log('[GroupMemberExporter] 🔍 策略3 - contact.id:', contactId);
            const match = String(contactId).match(/^(\d+)@c\.us$/);
            if (match && match[1]) {
                console.log('[GroupMemberExporter] ✅ 策略3成功，提取到:', match[1]);
                return match[1];
            } else {
                console.log('[GroupMemberExporter] ⚠️ 策略3失败');
            }
        }

        // 策略4: 使用原有的 extractPhone 方法作为后备
        const rawId = participant.id?._serialized || participant.id?.user || participant.id;
        console.log('[GroupMemberExporter] 🔍 策略4 - 使用 extractPhone，rawId:', rawId);
        const result = this.extractPhone(rawId);
        console.log('[GroupMemberExporter] 📤 最终返回:', result);
        return result;
    }

    /**
     * 从 ID 中提取电话号码（简单版本，作为后备）
     */
    extractPhone(id) {
        if (!id) return '';
        // 格式: 5511999999999@c.us 或 5511999999999@g.us
        const match = String(id).match(/^(\d+)@/);
        return match ? match[1] : id;
    }
    
    /**
     * 导出群组成员
     * @param {Array} groupIds - 群组ID数组
     * @param {Object} options - 导出选项
     */
    async exportMembers(groupIds, options = {}) {
        const {
            includeCurrentMembers = true,
            includePastMembers = false,
            includeAdminStatus = true,
            includePhoneNumbers = true,
            format = 'xlsx', // xlsx, csv, json
            onProgress = null
        } = options;
        
        console.log('[GroupMemberExporter] 开始导出成员...');
        console.log('[GroupMemberExporter] 群组数量:', groupIds.length);
        console.log('[GroupMemberExporter] 选项:', options);
        
        try {
            const waJsReady = await this.ensureWaJs();
            if (!waJsReady) {
                throw new Error('WA-JS 未就绪，无法导出');
            }
            
            const allData = [];
            let totalCurrent = 0;
            let totalPast = 0;
            
            for (let i = 0; i < groupIds.length; i++) {
                const groupId = groupIds[i];
                
                if (onProgress) {
                    onProgress({
                        current: i + 1,
                        total: groupIds.length,
                        groupId: groupId
                    });
                }
                
                // 获取群组信息
                let groupName = groupId;
                try {
                    const chat = await WPP.chat.get(groupId);
                    groupName = chat?.name || chat?.subject || chat?.formattedTitle || groupId;
                } catch (e) {
                    console.warn(`[GroupMemberExporter] 获取群组名称失败: ${groupId}`);
                }
                
                // 获取当前成员
                if (includeCurrentMembers) {
                    const currentMembers = await this.getGroupParticipants(groupId);
                    totalCurrent += currentMembers.length;
                    
                    currentMembers.forEach(member => {
                        const row = {
                            [this.getText('groupName')]: groupName,
                            [this.getText('groupId')]: groupId
                        };
                        
                        if (includePhoneNumbers) {
                            row[this.getText('phoneNumber')] = member.phone;
                        }
                        
                        row[this.getText('memberId')] = member.id;
                        row[this.getText('memberName')] = member.name;
                        
                        if (includeAdminStatus) {
                            row[this.getText('isAdmin')] = member.isAdmin ? 'Yes' : 'No';
                            row[this.getText('isSuperAdmin')] = member.isSuperAdmin ? 'Yes' : 'No';
                        }
                        
                        row[this.getText('status')] = this.getText('statusCurrent');
                        
                        allData.push(row);
                    });
                }
                
                // 获取过去的成员
                if (includePastMembers) {
                    const pastMembers = await this.getPastParticipants(groupId);
                    totalPast += pastMembers.length;
                    
                    pastMembers.forEach(member => {
                        const row = {
                            [this.getText('groupName')]: groupName,
                            [this.getText('groupId')]: groupId
                        };
                        
                        if (includePhoneNumbers) {
                            row[this.getText('phoneNumber')] = member.phone;
                        }
                        
                        row[this.getText('memberId')] = member.id;
                        row[this.getText('memberName')] = member.name;
                        
                        if (includeAdminStatus) {
                            row[this.getText('isAdmin')] = 'No';
                            row[this.getText('isSuperAdmin')] = 'No';
                        }
                        
                        row[this.getText('status')] = this.getText('statusLeft');
                        
                        allData.push(row);
                    });
                }
                
                // 添加小延迟避免请求过快
                if (i < groupIds.length - 1) {
                    await this.sleep(500);
                }
            }
            
            console.log(`[GroupMemberExporter] 导出完成: 当前成员 ${totalCurrent}, 过去成员 ${totalPast}`);
            
            // 导出文件
            await this.exportToFile(allData, format);
            
            return {
                success: true,
                totalMembers: allData.length,
                currentMembers: totalCurrent,
                pastMembers: totalPast
            };
            
        } catch (error) {
            console.error('[GroupMemberExporter] 导出失败:', error);
            throw error;
        }
    }

    /**
     * 导出数据到文件
     */
    async exportToFile(data, format) {
        if (data.length === 0) {
            throw new Error('没有数据可导出');
        }
        
        const timestamp = new Date().toISOString().slice(0, 10);
        const filename = `group_members_${timestamp}`;
        
        switch (format) {
            case 'json':
                this.downloadJSON(data, filename);
                break;
            case 'csv':
                await this.downloadCSV(data, filename);
                break;
            case 'xlsx':
            default:
                await this.downloadXLSX(data, filename);
                break;
        }
    }
    
    /**
     * 下载 JSON 文件
     */
    downloadJSON(data, filename) {
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
        this.downloadBlob(blob, `${filename}.json`);
    }
    
    /**
     * 下载 CSV 文件
     */
    async downloadCSV(data, filename) {
        const xlsx = await this.loadXLSX();
        if (!xlsx) {
            // 备用方案：手动生成 CSV
            this.downloadCSVManual(data, filename);
            return;
        }
        
        const ws = xlsx.utils.json_to_sheet(data);
        const csv = xlsx.utils.sheet_to_csv(ws);
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        this.downloadBlob(blob, `${filename}.csv`);
    }
    
    /**
     * 手动生成 CSV（备用方案）
     */
    downloadCSVManual(data, filename) {
        if (data.length === 0) return;
        
        const headers = Object.keys(data[0]);
        const csvRows = [headers.join(',')];
        
        data.forEach(row => {
            const values = headers.map(header => {
                const val = row[header] || '';
                // 转义包含逗号或引号的值
                if (val.toString().includes(',') || val.toString().includes('"')) {
                    return `"${val.toString().replace(/"/g, '""')}"`;
                }
                return val;
            });
            csvRows.push(values.join(','));
        });
        
        const csv = csvRows.join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        this.downloadBlob(blob, `${filename}.csv`);
    }
    
    /**
     * 下载 XLSX 文件
     */
    async downloadXLSX(data, filename) {
        const xlsx = await this.loadXLSX();
        if (!xlsx) {
            console.warn('[GroupMemberExporter] XLSX 不可用，降级为 CSV');
            await this.downloadCSV(data, filename);
            return;
        }
        
        const ws = xlsx.utils.json_to_sheet(data);
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, 'Group Members');
        
        // 设置列宽
        const colWidths = Object.keys(data[0] || {}).map(key => ({
            wch: Math.max(key.length, 15)
        }));
        ws['!cols'] = colWidths;
        
        xlsx.writeFile(wb, `${filename}.xlsx`);
    }
    
    /**
     * 下载 Blob 文件
     */
    downloadBlob(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    /**
     * 延迟函数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    /**
     * 显示导出对话框
     */
    showExportDialog() {
        this.currentLanguage = this.detectLanguage();
        this.injectStyles();
        
        // 移除已存在的模态框
        const existing = document.getElementById('groupMemberExportModal');
        if (existing) existing.remove();
        
        // 创建模态框
        const modalHTML = this.generateModalHTML();
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // 绑定事件
        this.bindEvents();
        
        // 加载群组列表
        this.loadGroupsToSelect();
    }
    
    /**
     * 生成模态框 HTML
     */
    generateModalHTML() {
        return `
            <div id="groupMemberExportModal" class="gme-modal-overlay">
                <div class="gme-modal-container">
                    <div class="gme-modal-header">
                        <div class="gme-modal-title">
                            <i class="mdi mdi-account-group-outline"></i>
                            <span>${this.getText('title')}</span>
                        </div>
                        <button class="gme-modal-close" id="gmeCloseBtn">
                            <i class="mdi mdi-close"></i>
                        </button>
                    </div>
                    <div class="gme-modal-body">
                        <p class="gme-subtitle">${this.getText('subtitle')}</p>
                        
                        <!-- 群组选择 -->
                        <div class="gme-section">
                            <div class="gme-section-title">
                                <i class="mdi mdi-account-group"></i>
                                ${this.getText('selectGroups')}
                            </div>
                            <select id="gmeGroupSelect" multiple="multiple" class="gme-select">
                            </select>
                            <div id="gmeGroupLoading" class="gme-loading">
                                <i class="mdi mdi-loading mdi-spin"></i>
                                ${this.getText('loadingGroups')}
                            </div>
                        </div>
                        
                        <!-- 导出选项 -->
                        <div class="gme-section">
                            <div class="gme-section-title">
                                <i class="mdi mdi-cog-outline"></i>
                                ${this.getText('exportOptions')}
                            </div>
                            <div class="gme-options">
                                <label class="gme-checkbox">
                                    <input type="checkbox" id="gmeIncludeCurrent" checked>
                                    <span>${this.getText('includeCurrentMembers')}</span>
                                </label>
                                <label class="gme-checkbox">
                                    <input type="checkbox" id="gmeIncludePast">
                                    <span>${this.getText('includePastMembers')}</span>
                                </label>
                                <label class="gme-checkbox">
                                    <input type="checkbox" id="gmeIncludeAdmin" checked>
                                    <span>${this.getText('includeAdminStatus')}</span>
                                </label>
                                <label class="gme-checkbox">
                                    <input type="checkbox" id="gmeIncludePhone" checked>
                                    <span>${this.getText('includePhoneNumbers')}</span>
                                </label>
                            </div>
                        </div>
                        
                        <!-- 导出格式 -->
                        <div class="gme-section">
                            <div class="gme-section-title">
                                <i class="mdi mdi-file-export-outline"></i>
                                ${this.getText('exportFormat')}
                            </div>
                            <div class="gme-format-options">
                                <label class="gme-radio">
                                    <input type="radio" name="gmeFormat" value="xlsx" checked>
                                    <span><i class="mdi mdi-file-excel"></i> Excel (.xlsx)</span>
                                </label>
                                <label class="gme-radio">
                                    <input type="radio" name="gmeFormat" value="csv">
                                    <span><i class="mdi mdi-file-delimited"></i> CSV (.csv)</span>
                                </label>
                                <label class="gme-radio">
                                    <input type="radio" name="gmeFormat" value="json">
                                    <span><i class="mdi mdi-code-json"></i> JSON (.json)</span>
                                </label>
                            </div>
                        </div>
                        
                        <!-- 进度显示 -->
                        <div id="gmeProgress" class="gme-progress" style="display: none;">
                            <div class="gme-progress-bar">
                                <div class="gme-progress-fill" id="gmeProgressFill"></div>
                            </div>
                            <div class="gme-progress-text" id="gmeProgressText"></div>
                        </div>
                    </div>
                    <div class="gme-modal-footer">
                        <button class="gme-btn gme-btn-secondary" id="gmeCancelBtn">
                            <i class="mdi mdi-close"></i>
                            ${this.getText('close')}
                        </button>
                        <button class="gme-btn gme-btn-primary" id="gmeExportBtn">
                            <i class="mdi mdi-export"></i>
                            ${this.getText('exportButton')}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 注入样式
     */
    injectStyles() {
        if (document.getElementById('gme-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'gme-styles';
        style.textContent = `
            .gme-modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 99999;
                animation: gmeFadeIn 0.2s ease-out;
            }
            
            @keyframes gmeFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            
            .gme-modal-container {
                background: #ffffff;
                border-radius: 16px;
                width: 90%;
                max-width: 550px;
                max-height: 85vh;
                display: flex;
                flex-direction: column;
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
                animation: gmeSlideIn 0.3s ease-out;
                overflow: hidden;
            }
            
            @keyframes gmeSlideIn {
                from { transform: translateY(-20px); opacity: 0; }
                to { transform: translateY(0); opacity: 1; }
            }
            
            .gme-modal-header {
                background: linear-gradient(135deg, #25D366 0%, #128C7E 100%);
                padding: 16px 20px;
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            
            .gme-modal-title {
                display: flex;
                align-items: center;
                gap: 10px;
                color: #ffffff;
                font-size: 16px;
                font-weight: 600;
            }
            
            .gme-modal-title i {
                font-size: 22px;
            }
            
            .gme-modal-close {
                background: rgba(255, 255, 255, 0.2);
                border: none;
                border-radius: 8px;
                width: 32px;
                height: 32px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: all 0.2s;
                color: #ffffff;
            }
            
            .gme-modal-close:hover {
                background: rgba(255, 255, 255, 0.3);
            }
            
            .gme-modal-body {
                flex: 1;
                overflow-y: auto;
                padding: 20px;
            }
            
            .gme-subtitle {
                color: #64748b;
                font-size: 14px;
                margin-bottom: 20px;
            }
            
            .gme-section {
                margin-bottom: 20px;
            }
            
            .gme-section-title {
                font-size: 14px;
                font-weight: 600;
                color: #334155;
                margin-bottom: 12px;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            
            .gme-section-title i {
                color: #25D366;
                font-size: 18px;
            }
            
            .gme-select {
                width: 100%;
                min-height: 100px;
                border: 2px solid #e2e8f0;
                border-radius: 8px;
                padding: 8px;
                font-size: 14px;
            }
            
            .gme-select:focus {
                border-color: #25D366;
                outline: none;
            }
            
            .gme-loading {
                display: flex;
                align-items: center;
                gap: 8px;
                color: #64748b;
                font-size: 13px;
                padding: 10px 0;
            }
            
            .gme-loading i {
                animation: spin 1s linear infinite;
            }
            
            @keyframes spin {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
            
            .gme-options {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            
            .gme-checkbox, .gme-radio {
                display: flex;
                align-items: center;
                gap: 10px;
                cursor: pointer;
                padding: 8px 12px;
                border-radius: 8px;
                transition: background 0.2s;
            }
            
            .gme-checkbox:hover, .gme-radio:hover {
                background: #f1f5f9;
            }
            
            .gme-checkbox input, .gme-radio input {
                width: 18px;
                height: 18px;
                accent-color: #25D366;
            }
            
            .gme-checkbox span, .gme-radio span {
                font-size: 14px;
                color: #334155;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            
            .gme-format-options {
                display: flex;
                gap: 12px;
                flex-wrap: wrap;
            }
            
            .gme-format-options .gme-radio {
                flex: 1;
                min-width: 140px;
                border: 2px solid #e2e8f0;
                justify-content: center;
            }
            
            .gme-format-options .gme-radio:has(input:checked) {
                border-color: #25D366;
                background: rgba(37, 211, 102, 0.1);
            }
            
            .gme-progress {
                margin-top: 16px;
                padding: 16px;
                background: #f8fafc;
                border-radius: 8px;
            }
            
            .gme-progress-bar {
                height: 8px;
                background: #e2e8f0;
                border-radius: 4px;
                overflow: hidden;
            }
            
            .gme-progress-fill {
                height: 100%;
                background: linear-gradient(90deg, #25D366, #128C7E);
                border-radius: 4px;
                transition: width 0.3s ease;
                width: 0%;
            }
            
            .gme-progress-text {
                margin-top: 8px;
                font-size: 13px;
                color: #64748b;
                text-align: center;
            }
            
            .gme-modal-footer {
                padding: 16px 20px;
                background: #f8fafc;
                border-top: 1px solid #e2e8f0;
                display: flex;
                justify-content: flex-end;
                gap: 12px;
            }
            
            .gme-btn {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 10px 20px;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
                border: none;
            }
            
            .gme-btn-secondary {
                background: #ffffff;
                color: #64748b;
                border: 1px solid #e2e8f0;
            }
            
            .gme-btn-secondary:hover {
                background: #f1f5f9;
            }
            
            .gme-btn-primary {
                background: linear-gradient(135deg, #25D366 0%, #128C7E 100%);
                color: #ffffff;
            }
            
            .gme-btn-primary:hover {
                transform: translateY(-1px);
                box-shadow: 0 4px 12px rgba(37, 211, 102, 0.4);
            }
            
            .gme-btn-primary:disabled {
                opacity: 0.6;
                cursor: not-allowed;
                transform: none;
            }
        `;
        document.head.appendChild(style);
    }
    
    /**
     * 绑定事件
     */
    bindEvents() {
        // 关闭按钮
        document.getElementById('gmeCloseBtn')?.addEventListener('click', () => this.closeModal());
        document.getElementById('gmeCancelBtn')?.addEventListener('click', () => this.closeModal());
        
        // 点击遮罩关闭
        document.getElementById('groupMemberExportModal')?.addEventListener('click', (e) => {
            if (e.target.id === 'groupMemberExportModal') {
                this.closeModal();
            }
        });
        
        // 导出按钮
        document.getElementById('gmeExportBtn')?.addEventListener('click', () => this.handleExport());
    }
    
    /**
     * 关闭模态框
     */
    closeModal() {
        const modal = document.getElementById('groupMemberExportModal');
        if (modal) {
            modal.style.animation = 'gmeFadeIn 0.2s ease-out reverse';
            setTimeout(() => modal.remove(), 200);
        }
    }
    
    /**
     * 加载群组到选择框
     */
    async loadGroupsToSelect() {
        const select = document.getElementById('gmeGroupSelect');
        const loading = document.getElementById('gmeGroupLoading');
        
        if (!select) return;
        
        try {
            const groups = await this.getAllGroups();
            
            loading.style.display = 'none';
            
            if (groups.length === 0) {
                select.innerHTML = `<option disabled>${this.getText('noGroupsFound')}</option>`;
                return;
            }
            
            select.innerHTML = groups.map(g => 
                `<option value="${g.id}">${g.name}</option>`
            ).join('');
            
            // 如果有 selectize，初始化它
            if (typeof $ !== 'undefined' && $.fn.selectize) {
                $(select).selectize({
                    plugins: ['remove_button'],
                    placeholder: this.getText('selectGroupsPlaceholder'),
                    maxItems: null
                });
            }
            
        } catch (error) {
            console.error('[GroupMemberExporter] 加载群组失败:', error);
            loading.innerHTML = `<i class="mdi mdi-alert"></i> ${this.getText('noGroupsFound')}`;
        }
    }
    
    /**
     * 处理导出
     */
    async handleExport() {
        const select = document.getElementById('gmeGroupSelect');
        const exportBtn = document.getElementById('gmeExportBtn');
        const progressDiv = document.getElementById('gmeProgress');
        const progressFill = document.getElementById('gmeProgressFill');
        const progressText = document.getElementById('gmeProgressText');
        
        // 获取选中的群组
        let selectedGroups = [];
        
        // 检查是否使用了 selectize
        if (select.selectize) {
            selectedGroups = select.selectize.getValue();
        } else {
            selectedGroups = Array.from(select.selectedOptions).map(opt => opt.value);
        }
        
        if (selectedGroups.length === 0) {
            if (typeof toastr !== 'undefined') {
                toastr.warning(this.getText('noGroupsSelected'));
            } else {
                alert(this.getText('noGroupsSelected'));
            }
            return;
        }
        
        // 获取选项
        const options = {
            includeCurrentMembers: document.getElementById('gmeIncludeCurrent')?.checked ?? true,
            includePastMembers: document.getElementById('gmeIncludePast')?.checked ?? false,
            includeAdminStatus: document.getElementById('gmeIncludeAdmin')?.checked ?? true,
            includePhoneNumbers: document.getElementById('gmeIncludePhone')?.checked ?? true,
            format: document.querySelector('input[name="gmeFormat"]:checked')?.value || 'xlsx',
            onProgress: (progress) => {
                const percent = (progress.current / progress.total) * 100;
                progressFill.style.width = `${percent}%`;
                progressText.textContent = `${this.getText('processing')} ${progress.current} ${this.getText('of')} ${progress.total}`;
            }
        };
        
        // 禁用按钮，显示进度
        exportBtn.disabled = true;
        exportBtn.innerHTML = `<i class="mdi mdi-loading mdi-spin"></i> ${this.getText('exporting')}`;
        progressDiv.style.display = 'block';
        progressFill.style.width = '0%';
        
        try {
            const result = await this.exportMembers(selectedGroups, options);
            
            progressFill.style.width = '100%';
            progressText.textContent = `${this.getText('totalMembers')}: ${result.totalMembers}`;
            
            if (typeof toastr !== 'undefined') {
                toastr.success(this.getText('exportSuccess'));
            }
            
            // 延迟关闭
            setTimeout(() => this.closeModal(), 1500);
            
        } catch (error) {
            console.error('[GroupMemberExporter] 导出失败:', error);
            
            if (typeof toastr !== 'undefined') {
                toastr.error(`${this.getText('exportFailed')}: ${error.message}`);
            } else {
                alert(`${this.getText('exportFailed')}: ${error.message}`);
            }
            
            progressDiv.style.display = 'none';
        } finally {
            exportBtn.disabled = false;
            exportBtn.innerHTML = `<i class="mdi mdi-export"></i> ${this.getText('exportButton')}`;
        }
    }
}

// 创建全局实例
window.groupMemberExporter = new GroupMemberExporter();

// 导出类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GroupMemberExporter;
}

console.log('✅ [GroupMemberExporter] 群组成员导出模块已加载');
