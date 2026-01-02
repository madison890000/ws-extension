/**
 * A.I. Assistant Module - UI Extensions
 * UI扩展功能 - 补充缺失的事件绑定
 */

const AIAssistantUIExtensions = {
    /**
     * 绑定设备管理事件
     */
    bindDeviceEvents() {
        // 连接设备
        $('#adddispositivo').on('click', async () => {
            $('.qr_desconectado').hide();
            $('.qr_conectando').show();
            
            try {
                const number = prompt('Por favor, insira o número de telefone (com código do país):');
                if (!number) {
                    $('.qr_conectando').hide();
                    $('.qr_desconectado').show();
                    return;
                }
                
                // 验证号码格式
                if (!AIAssistantDevice.validatePhoneNumber(number)) {
                    throw new Error('Formato de número de telefone inválido');
                }
                
                const formattedNumber = AIAssistantDevice.formatPhoneNumber(number);
                const result = await AIAssistantDevice.connectDevice(formattedNumber);
                
                if (result.success && result.qr) {
                    // 显示QR码
                    this.showQRCode(result.qr);
                    
                    // 监控连接状态
                    const monitor = AIAssistantDevice.monitorDeviceStatus(formattedNumber, (status) => {
                        if (status.online) {
                            $('.qr_conectando').hide();
                            $('.qr_conectado').show();
                            $('#meu-numero').text(status.number);
                            $('#meu-status').text('Online');
                            monitor.stop();
                            
                            // 记录连接
                            AIAssistantDevice.recordConnection(formattedNumber, 'online', 'connect');
                            alertify.success('Dispositivo conectado com sucesso!');
                        }
                    });
                } else {
                    throw new Error(result.error || 'Falha na conexão');
                }
            } catch (error) {
                console.error('Device connection failed:', error);
                alertify.error('Falha ao conectar dispositivo: ' + error.message);
                $('.qr_conectando').hide();
                $('.qr_desconectado').show();
            }
        });

        // 断开设备
        $('#del-dispositivo').on('click', async () => {
            if (!confirm('Tem certeza de que deseja desconectar o dispositivo?')) {
                return;
            }
            
            try {
                const number = await AIAssistantDevice.getCurrentDevice();
                if (!number) {
                    throw new Error('Dispositivo atual não encontrado');
                }
                
                const result = await AIAssistantDevice.disconnectDevice(number);
                
                if (result.success) {
                    $('.qr_conectado').hide();
                    $('.qr_desconectado').show();
                    
                    // 记录断开
                    await AIAssistantDevice.recordConnection(number, 'offline', 'disconnect');
                    alertify.success('Dispositivo desconectado com sucesso');
                } else {
                    throw new Error(result.error);
                }
            } catch (error) {
                console.error('Device disconnection failed:', error);
                alertify.error('Falha ao desconectar: ' + error.message);
            }
        });

        // 取消连接
        $('#cancelaconexao').on('click', () => {
            $('.qr_conectando').hide();
            $('.qr_desconectado').show();
        });
    },

    /**
     * 显示QR码
     */
    showQRCode(qrData) {
        // 在连接界面显示QR码
        const qrContainer = $('.qr_conectando').find('.demo');
        qrContainer.html(`
            <div style="background: white; padding: 20px; border-radius: 10px; text-align: center;">
                <img src="${qrData}" alt="QR Code" style="max-width: 250px; max-height: 250px;" />
                <p style="margin-top: 10px; color: #666;">Escaneie este código QR com WhatsApp</p>
            </div>
        `);
    },

    /**
     * 绑定语音克隆事件
     */
    bindVoiceCloneEvents() {
        // 创建语音克隆
        $('#voz-personal').on('click', async () => {
            try {
                const name = prompt('Digite um nome para o clone de voz:');
                if (!name) return;
                
                const fileInput = document.createElement('input');
                fileInput.type = 'file';
                fileInput.accept = 'audio/*';
                fileInput.multiple = true;
                
                fileInput.onchange = async (e) => {
                    const files = Array.from(e.target.files);
                    if (files.length === 0) {
                        alertify.warning('Nenhum arquivo selecionado');
                        return;
                    }
                    
                    if (files.length < 3) {
                        alertify.warning('Por favor, selecione pelo menos 3 arquivos de áudio');
                        return;
                    }
                    
                    alertify.message('Processando arquivos de áudio...');
                    
                    // 转换音频文件为base64
                    const audioPromises = files.map(file => 
                        AIAssistantVoice.convertAudioToBase64(file)
                    );
                    
                    const audios = await Promise.all(audioPromises);
                    
                    // 获取当前设备号码
                    const number = await AIAssistantDevice.getCurrentDevice();
                    if (!number) {
                        throw new Error('Nenhum dispositivo conectado');
                    }
                    
                    alertify.message('Criando clone de voz...');
                    const result = await AIAssistantVoice.createVoiceClone(number, name, audios);
                    
                    if (result.success || result.status === 'created') {
                        alertify.success('Clone de voz criado com sucesso!');
                        await this.loadVoices();
                    } else {
                        throw new Error('Falha ao criar clone de voz');
                    }
                };
                
                fileInput.click();
            } catch (error) {
                console.error('Voice clone creation failed:', error);
                alertify.error('Erro ao criar clone de voz: ' + error.message);
            }
        });

        // 删除语音克隆
        $('#deleta-voz').on('click', async () => {
            if (!confirm('Tem certeza de que deseja excluir o clone de voz?')) {
                return;
            }
            
            try {
                const number = await AIAssistantDevice.getCurrentDevice();
                if (!number) {
                    throw new Error('Nenhum dispositivo conectado');
                }
                
                const result = await AIAssistantVoice.deleteVoiceClone(number);
                
                if (result.success || result.status === 'deleted') {
                    alertify.success('Clone de voz excluído com sucesso!');
                    await this.loadVoices();
                } else {
                    throw new Error('Falha ao excluir clone de voz');
                }
            } catch (error) {
                console.error('Voice clone deletion failed:', error);
                alertify.error('Erro ao excluir clone de voz: ' + error.message);
            }
        });

        // 语音克隆配置
        $('#voz-personal-config').on('click', () => {
            alertify.message('Funcionalidade em desenvolvimento');
        });
    },

    /**
     * 加载语音列表
     */
    async loadVoices() {
        try {
            const voices = await AIAssistantVoice.getAvailableVoices();
            
            const voiceOptions = voices.map(voice => 
                `<option value="${voice.id}">${voice.name} (${voice.language})</option>`
            ).join('');
            
            $('#voz-resposta').html(
                `<option value="">Selecione uma voz</option>${voiceOptions}`
            );
            
            console.log(`Loaded ${voices.length} voices`);
        } catch (error) {
            console.error('Failed to load voices:', error);
            // 使用默认选项
            $('#voz-resposta').html(`
                <option value="">Selecione uma voz</option>
                <option value="default">Voz Padrão</option>
                <option value="female">Voz Feminina</option>
                <option value="male">Voz Masculina</option>
            `);
        }
    },

    /**
     * 加载标签列表
     */
    async loadLabels() {
        try {
            // 使用WPP API获取标签
            if (typeof WPP !== 'undefined' && WPP.labels) {
                const labels = await WPP.labels.getAll();
                
                const labelOptions = labels.map(label => 
                    `<option value="${label.id}">${label.name}</option>`
                ).join('');
                
                $('#etiqueta-naoenviar').append(labelOptions);
                $('#etiqueta-marcartodos').append(labelOptions);
                
                console.log(`Loaded ${labels.length} labels`);
            } else {
                console.warn('WPP labels API not available');
            }
        } catch (error) {
            console.error('Failed to load labels:', error);
        }
    },

    /**
     * 绑定工作时间事件
     */
    bindWorkingHoursEvents() {
        // 添加工作时段
        $('#add-data').on('click', () => {
            const newId = Date.now();
            const diasDaSemana = AIAssistantUI.t('select_diasdasemana');
            const acao = AIAssistantUI.t('select_acao');
            const ate = AIAssistantUI.t('titulo_ate_');
            
            const newTimeSlot = `
                <div class="row mt-2" id="horario-${newId}">
                    <select class="custom-select ml-2 mr-2 dia_" id="dia-${newId}" 
                            style="height: 28px;font-size: 15px;font-weight: 400;width: 162px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;">
                        ${diasDaSemana}
                    </select>
                    
                    <select id="ativar-${newId}" class="custom-select ml-0 mr-2 ativar_" 
                            style="height: 28px;font-size: 15px;font-weight: 400;width: 149px;padding-top: 1px !important;border-style: dotted;border-width: 2px;padding-bottom: 0px;">
                        ${acao}
                    </select>

                    <input id="inicio-${newId}" type="time" class="form-control" name="horario-inicial" required="" 
                           style="width: 104px;height: 27px;border-style: dotted;border-width: 2px;font-weight: 400;">
                    
                    <label for="horario-inicial" style="font-size: 13px;margin-top: 10px;margin-left: 10px;margin-right: 10px;">
                        ${ate}
                    </label>
                    
                    <input id="fim-${newId}" type="time" class="form-control" name="horario-final" required="" 
                           style="width: 105px;height: 27px;border-style: dotted;border-width: 2px;font-weight: 400;">
                    
                    <button class="btn btn-sm btn-danger ml-2 remove-time-slot" data-id="${newId}" 
                            style="height: 27px; padding: 0 8px;">
                        <i class="mdi mdi-delete"></i>
                    </button>
                </div>
            `;
            
            $('#datas').append(newTimeSlot);
        });

        // 删除工作时段
        $(document).on('click', '.remove-time-slot', function() {
            const id = $(this).data('id');
            $(`#horario-${id}`).fadeOut(300, function() {
                $(this).remove();
            });
        });
    },

    /**
     * 加载报告数据
     */
    async loadReportsData() {
        try {
            const stats = await AIAssistantStorage.getStats();
            
            // 更新统计卡片
            $('#total-messages').text(stats.todayCount);
            $('#success-rate').text('100%'); // 需要实际计算
            $('#active-conversations').text(stats.privateCount + stats.groupCount);
            $('#response-time').text('2s'); // 需要实际计算
            
            // 加载对话表格
            await this.loadConversationsTable();
            
            console.log('Reports data loaded successfully');
        } catch (error) {
            console.error('Failed to load reports data:', error);
        }
    },

    /**
     * 加载对话表格
     */
    async loadConversationsTable() {
        try {
            // 这里需要实现从存储中获取对话记录的逻辑
            const tableBody = $('#conversations-table');
            
            // 示例数据（实际应从存储加载）
            const sampleData = `
                <tr>
                    <td>1</td>
                    <td>+55 21 98765-4321</td>
                    <td>Olá, como posso ajudar?</td>
                    <td>Estou interessado em seus produtos</td>
                    <td><span class="badge badge-success">Respondido</span></td>
                    <td>${new Date().toLocaleString('pt-BR')}</td>
                </tr>
            `;
            
            tableBody.html(sampleData);
        } catch (error) {
            console.error('Failed to load conversations table:', error);
        }
    },

    /**
     * 初始化所有扩展功能
     */
    init() {
        this.bindDeviceEvents();
        this.bindVoiceCloneEvents();
        this.bindWorkingHoursEvents();
        this.loadVoices();
        this.loadLabels();
        
        console.log('[AIAssistantUIExtensions] All extensions initialized');
    }
};

// 导出到全局作用域（浏览器环境）
if (typeof window !== 'undefined') {
    window.AIAssistantUIExtensions = AIAssistantUIExtensions;
}

// 同时支持 Node.js 环境（用于测试）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIAssistantUIExtensions;
}
