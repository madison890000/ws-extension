/**
 * Chatbot Flow Module - UI
 * Drawflow 编辑器UI实现
 * 
 * 注意：需要先加载 Drawflow 库
 * CDN: https://cdn.jsdelivr.net/npm/drawflow@0.0.60/dist/drawflow.min.js
 */

class ChatbotFlowUI {
    constructor() {
        this.editor = null;
        this.nodesManager = null;
        this.container = null;
        this.isLocked = false;
        this.zoom = 1;
        this.isOpen = false;  // 防止重复打开
    }

    /**
     * 显示 Chatbot Flow 编辑器
     */
    show() {
        // 防止重复打开
        if (this.isOpen) {
            console.log('[ChatbotFlow] ⚠️ 编辑器已经打开，忽略重复调用');
            return;
        }
        this.isOpen = true;
        
        console.log('[ChatbotFlow] Showing editor...');
        
        // 生成编辑器HTML
        const editorHTML = this.generateEditorHTML();
        
        // 使用 Alertify 创建全屏对话框
        if (typeof alertify !== 'undefined') {
            const dialog = alertify.confirm(editorHTML, 
                (ok, cancel) => {
                    // 保存按钮回调
                    if (ok) {
                        this.saveFlow();
                    }
                },
                () => {
                    // 关闭回调
                    this.close();
                }
            )
            .set('title', `<i class="mdi mdi-robot mr-1 pr-2"></i> ${getChatbotFlowText('editorTitle')}`)
            .set('transition', 'fade')
            .set('modal', false)
            .set('maximizable', true)
            .set('resizable', true)
            .set('labels', {
                ok: getChatbotFlowText('saveButton'),
                cancel: getChatbotFlowText('closeButton')
            });
            
            // 强制设置全屏尺寸（贴顶显示）
            setTimeout(() => {
                const dialogElement = document.querySelector('.ajs-dialog');
                if (dialogElement) {
                    // 添加特定标识，确保只有聊天机器人流程编辑器被修复
                    dialogElement.setAttribute('data-chatbot-flow', 'true');
                    dialogElement.style.cssText = `
                        width: 100vw !important;
                        height: 100vh !important;
                        max-width: 100vw !important;
                        max-height: 100vh !important;
                        top: 0 !important;
                        left: 0 !important;
                        position: fixed !important;
                        margin: 0 !important;
                        transform: none !important;
                        z-index: 10000 !important;
                    `;
                    
                    const contentElement = dialogElement.querySelector('.ajs-content');
                    if (contentElement) {
                        contentElement.style.cssText = `
                            height: calc(100vh - 120px) !important;
                            max-height: calc(100vh - 120px) !important;
                            overflow: auto !important;
                            padding: 10px !important;
                        `;
                    }
                    
                    // 设置头部样式
                    const headerElement = dialogElement.querySelector('.ajs-header');
                    if (headerElement) {
                        headerElement.style.cssText = `
                            padding: 10px 15px !important;
                            background: #f8f9fa !important;
                            border-bottom: 1px solid #dee2e6 !important;
                        `;
                    }
                    
                    // 隐藏底部按钮区域（保存和关闭按钮）
                    const footerElement = dialogElement.querySelector('.ajs-footer');
                    if (footerElement) {
                        footerElement.style.cssText = `
                            display: none !important;
                        `;
                    }
                    
                    console.log('[ChatbotFlow] ✅ 强制设置全屏贴顶尺寸');
                }
            }, 50);
            
            // 延迟初始化，等待DOM渲染
            setTimeout(() => {
                this.initializeDrawflow();
                this.nodesManager = new ChatbotFlowNodes(this.editor);
                this.setupToolbar();
                this.setupDragAndDrop();
                this.loadFlow();
            }, 100);
        } else {
            console.error('[ChatbotFlow] Alertify not available, using fallback');
            this.createContainer();
            this.initializeDrawflow();
            this.nodesManager = new ChatbotFlowNodes(this.editor);
            this.setupToolbar();
            this.setupDragAndDrop();
            this.loadFlow();
        }
    }

    /**
     * 生成编辑器HTML内容
     */
    generateEditorHTML() {
        return `
            <div id="dlgContent">
                <div id="corpoauto">
                    <!-- 顶部说明卡片 -->
                    <div class="col-xl-12 mt-2">
                        <div class="card bg-primary mini-stat position-relative">
                            <div class="card-body">
                                <div class="mini-stat-desc">
                                    <div class="text-white mt-2 mb-2">
                                        ${getChatbotFlowText('editorDescription')}
                                        <h6 class="text-uppercase verti-label text-white-50" style="font-size: 0.50rem; top: 30px;">
                                            <strong>WhatsUp+</strong>
                                        </h6>
                                    </div>
                                    <div class="mini-stat-icon">
                                        <i class="mdi mdi-robot display-2"></i>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Wrapper -->
                    <div class="wrapper">
                        <!-- Sidebar -->
                        <div class="col">
                            <!-- 基础节点 -->
                            <div class="drag-drawflow" draggable="true" id="cbinicio" data-node="start">
                                <i class="mdi mdi-file-certificate-outline"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeStart')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbfunil" data-node="funnel">
                                <i class="mdi mdi-filter"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeFunnel')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbtrigger" data-node="trigger">
                                <i class="mdi mdi-message-alert"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeTrigger')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbmensagem" data-node="message">
                                <i class="mdi mdi-message-plus"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeMessage')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbcaptura" data-node="capture">
                                <i class="mdi mdi-message-plus"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeCapture')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbresposta" data-node="response">
                                <i class="mdi mdi-message-reply-text"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeResponse')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbrespostabotoes" data-node="buttonresponse">
                                <i class="mdi mdi-message-settings"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeButtonResponse')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbrespostalista" data-node="listresponse">
                                <i class="mdi mdi-format-list-bulleted-square"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeListResponse')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbmensagemsalva" data-node="savedmessage">
                                <i class="mdi mdi-message-reply-text"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeSavedMessage')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbwebhook" data-node="webhook">
                                <i class="mdi mdi-webhook"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeWebhook')}</span>
                            </div>
                            
                            <!-- 群组节点 -->
                            <div class="drag-drawflow" draggable="true" id="cbacoesdegrupos" data-node="groupactions">
                                <i class="mdi mdi-credit-card-plus-outline"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeGroupActions')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbacoesdelistadegrupos" data-node="grouplistactions">
                                <i class="mdi mdi-newspaper-variant-multiple"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeGroupListActions')}</span>
                            </div>
                            
                            <!-- WhatsApp功能节点 -->
                            <div class="drag-drawflow" draggable="true" id="cbetiquetas" data-node="labels">
                                <i class="mdi mdi-label-outline"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeLabels')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbreagir" data-node="react">
                                <i class="mdi mdi-sticker-emoji"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeReact')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbfixar" data-node="pin">
                                <i class="mdi mdi-pin-outline"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodePin')}</span>
                            </div>
                            <div class="drag-drawflow" draggable="true" id="cbarquivar" data-node="archive">
                                <i class="mdi mdi-archive-outline"></i><span style="font-size: 0.90em;"> ${getChatbotFlowText('nodeArchive')}</span>
                            </div>
                        </div>

                        <!-- Canvas -->
                        <div class="col-right">
                            <!-- 工具栏按钮（放在 drawflow 外面，避免被清空） -->
                            <div class="drawflow-toolbar">
                                <div class="btn-deletar" style="background: rgb(247 141 141);">${getChatbotFlowText('deleteButton')}</div>
                                <div class="btn-clear" style="background: #c3c3c3;">${getChatbotFlowText('clearButton')}</div>
                                <div class="btn-export">${getChatbotFlowText('saveButton')}</div>
                            </div>
                            <div class="btn-lock">
                                <i id="lock" class="mdi mdi-lock" style="display:none;"></i>
                                <i id="unlock" class="mdi mdi-lock-open-variant-outline"></i>
                            </div>
                            <div class="bar-zoom">
                                <i class="mdi mdi-magnify-minus-outline" id="zoom-out"></i>
                                <i class="mdi mdi-magnify" id="zoom-reset"></i>
                                <i class="mdi mdi-magnify-plus" id="zoom-in"></i>
                            </div>
                            <!-- Drawflow 画布容器 -->
                            <div id="drawflow"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 创建编辑器容器（降级方案：不使用Alertify时）
     */
    createContainer() {
        // 移除旧容器
        const oldContainer = document.getElementById('chatbot-flow-container');
        if (oldContainer) {
            oldContainer.remove();
        }

        // 创建全屏容器
        const html = `
            <div id="chatbot-flow-container" style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 9999; background: white; overflow: auto;">
                ${this.generateEditorHTML()}
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', html);
        this.container = document.getElementById('chatbot-flow-container');
    }

    /**
     * 初始化 Drawflow
     */
    initializeDrawflow() {
        // 检查 Drawflow 是否可用
        if (typeof Drawflow === 'undefined') {
            console.error('[ChatbotFlow] Drawflow library not loaded!');
            alert(getChatbotFlowText('drawflowNotLoaded'));
            return;
        }

        const drawflowElement = document.getElementById('drawflow');
        if (!drawflowElement) {
            console.error('[ChatbotFlow] Drawflow container not found!');
            return;
        }
        
        // 🔧 关键修复：先彻底清理旧的编辑器实例和 DOM
        if (this.editor) {
            console.log('[ChatbotFlow] 🧹 销毁旧的编辑器实例');
            try {
                this.editor.clear();
            } catch (e) {
                // 忽略清理错误
            }
            this.editor = null;
        }
        
        // 清空 DOM 容器内的所有内容
        drawflowElement.innerHTML = '';
        
        // 创建新的编辑器实例
        this.editor = new Drawflow(drawflowElement);
        
        // 启动编辑器
        this.editor.start();
        
        console.log('[ChatbotFlow] ✅ Drawflow initialized:', this.editor);
    }

    /**
     * 设置工具栏事件
     */
    setupToolbar() {
        // 保存按钮
        const saveBtn = document.querySelector('.btn-export');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                this.saveFlow();
            });
        }

        // 清空按钮
        const clearBtn = document.querySelector('.btn-clear');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                const confirmText = getChatbotFlowText('clearConfirm');
                if (confirm(confirmText)) {
                    try {
                        if (this.editor) {
                            this.editor.clearModuleSelected();
                            console.log('[ChatbotFlow] ✅ 画布已清空');
                            if (typeof toastr !== 'undefined') {
                                toastr.success(getChatbotFlowText('canvasCleared'));
                            }
                        } else {
                            console.error('[ChatbotFlow] ❌ Editor未初始化');
                        }
                    } catch (error) {
                        console.error('[ChatbotFlow] ❌ 清空画布失败:', error);
                        if (typeof toastr !== 'undefined') {
                            toastr.error('清空失败: ' + error.message);
                        }
                    }
                }
            });
        }

        // 删除按钮
        const deleteBtn = document.querySelector('.btn-deletar');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => {
                if (confirm(getChatbotFlowText('deleteConfirm'))) {
                    this.deleteFlow();
                }
            });
        }

        // 缩放按钮
        const zoomOut = document.getElementById('zoom-out');
        const zoomReset = document.getElementById('zoom-reset');
        const zoomIn = document.getElementById('zoom-in');
        
        if (zoomOut) zoomOut.addEventListener('click', () => this.zoomOut());
        if (zoomReset) zoomReset.addEventListener('click', () => this.zoomReset());
        if (zoomIn) zoomIn.addEventListener('click', () => this.zoomIn());

        // 锁定按钮
        const lockBtn = document.querySelector('.btn-lock');
        if (lockBtn) {
            lockBtn.addEventListener('click', () => this.toggleLock());
        }
    }

    /**
     * 设置拖拽功能
     */
    setupDragAndDrop() {
        // 设置各个节点的拖拽事件（包含所有16种节点）
        const nodeIds = [
            'cbinicio', 'cbfunil', 'cbtrigger', 'cbmensagem', 'cbcaptura', 'cbresposta',
            'cbrespostabotoes', 'cbrespostalista', 'cbmensagemsalva',
            'cbwebhook', 'cbacoesdegrupos', 'cbacoesdelistadegrupos',
            'cbetiquetas', 'cbreagir', 'cbfixar', 'cbarquivar'
        ];

        nodeIds.forEach(nodeId => {
            const element = document.getElementById(nodeId);
            if (element) {
                element.ondragstart = (ev) => {
                    const nodeType = ev.target.getAttribute('data-node') || ev.currentTarget.getAttribute('data-node');
                    ev.dataTransfer.setData('node', nodeType);
                    console.log('[ChatbotFlow] Dragging node:', nodeType);
                };
            }
        });

        // 设置画布的拖拽接收事件
        const drawflowCanvas = document.getElementById('drawflow');
        if (drawflowCanvas) {
            drawflowCanvas.ondragover = (ev) => {
                ev.preventDefault();
            };

            drawflowCanvas.ondrop = (ev) => {
                ev.preventDefault();
                const nodeType = ev.dataTransfer.getData('node');
                
                if (nodeType && this.nodesManager) {
                    console.log('[ChatbotFlow] Dropping node:', nodeType, 'at', ev.clientX, ev.clientY);
                    this.nodesManager.addNode(nodeType, ev.clientX, ev.clientY);
                }
            };
        }
    }

    /**
     * 保存流程
     * 提供详细的用户反馈信息
     */
    async saveFlow() {
        try {
            if (!this.editor) {
                throw new Error(getChatbotFlowText('editorNotInitialized'));
            }
            
            // 在导出前，先更新所有节点的数据（从HTML表单提取）
            this.updateAllNodesData();
            
            const drawflowData = this.editor.export();
            const savedMessages = window.chatbotFlowStorage?.getSavedMessages() || [];
            
            // 调试：检查导出的节点数量
            const nodeCount = Object.keys(drawflowData?.drawflow?.Home?.data || {}).length;
            console.log('[ChatbotFlow] 🔍 导出的节点数量:', nodeCount);
            console.log('[ChatbotFlow] 🔍 导出的数据结构:', JSON.stringify(drawflowData, null, 2).substring(0, 500));
            
            console.log('[ChatbotFlow] 开始保存流程...', drawflowData);
            
            // 显示加载提示
            toastr.info(getChatbotFlowText('saving'), '', { 
                timeOut: 0, 
                extendedTimeOut: 0, 
                closeButton: true 
            });
            
            // 调用保存
            const result = await window.chatbotFlowStorage.saveFlow(drawflowData, savedMessages);
            
            // 清除加载提示
            if (typeof toastr.clear === 'function') {
                toastr.clear();
            }
            
            // 根据结果显示不同的反馈
            if (result.success) {
                // 成功保存
                let successMessage = getChatbotFlowText('saveSuccessMessage');
                
                // 如果使用的是临时ID，给出警告
                if (result.isTemporary) {
                    toastr.warning(
                        successMessage + '\n\n' + getChatbotFlowText('tempUserIdWarning'),
                        getChatbotFlowText('saveSuccessTemp'),
                        { timeOut: 8000, closeButton: true }
                    );
                } else {
                    // 显示用户ID信息
                    const userIdDisplay = result.userId.length > 20 
                        ? result.userId.substring(0, 20) + '...' 
                        : result.userId;
                        
                    toastr.success(
                        successMessage + `\n\nUser ID: ${userIdDisplay}`,
                        getChatbotFlowText('saveSuccessTitle'),
                        { timeOut: 3000 }
                    );
                }
            } else {
                // 保存失败
                if (result.savedLocally) {
                    // 服务器失败但本地成功
                    toastr.warning(
                        getChatbotFlowText('serverSaveFailed', { message: result.message }),
                        getChatbotFlowText('partialSuccess'),
                        { timeOut: 8000, closeButton: true }
                    );
                } else {
                    // 完全失败
                    toastr.error(
                        getChatbotFlowText('saveFailedMessage', { message: result.message, userId: result.userId }),
                        getChatbotFlowText('saveFailedTitle'),
                        { timeOut: 6000, closeButton: true }
                    );
                }
            }
            
        } catch (error) {
            if (typeof toastr.clear === 'function') {
                toastr.clear();
            }
            console.error('[ChatbotFlow] 保存出错:', error);
            toastr.error(
                getChatbotFlowText('saveException', { message: error.message }),
                getChatbotFlowText('saveExceptionTitle'),
                { timeOut: 8000, closeButton: true }
            );
        }
    }

    /**
     * 更新所有节点的数据（从HTML元素提取到data对象）
     * Drawflow不会自动保存HTML表单数据，需要手动提取
     */
    updateAllNodesData() {
        if (!this.editor) return;
        
        try {
            const exportData = this.editor.export();
            const nodes = exportData.drawflow.Home.data;
            
            Object.keys(nodes).forEach(nodeId => {
                const node = nodes[nodeId];
                const nodeElement = document.getElementById(`node-${nodeId}`);
                
                if (!nodeElement) return;
                
                // 根据节点类型提取不同的数据
                switch(node.name) {
                    case 'start':
                        const startSelect = nodeElement.querySelector('[df-starttype]');
                        if (startSelect) {
                            this.editor.updateNodeDataFromId(nodeId, {
                                starttype: startSelect.value
                            });
                        }
                        break;
                        
                    case 'message':
                        const messageInput = nodeElement.querySelector('[df-message]');
                        if (messageInput) {
                            this.editor.updateNodeDataFromId(nodeId, {
                                message: messageInput.value
                            });
                        }
                        break;
                        
                    case 'response':
                        const templateTextarea = nodeElement.querySelector('[df-template]');
                        if (templateTextarea) {
                            this.editor.updateNodeDataFromId(nodeId, {
                                template: templateTextarea.value
                            });
                        }
                        break;
                        
                    case 'capture':
                        const msgCaptura = nodeElement.querySelector('[df-msgcaptura]');
                        const acaoSalvar = nodeElement.querySelector('[df-acaosalvar]');
                        const msgErrada = nodeElement.querySelector('[df-msgerrada]');
                        
                        this.editor.updateNodeDataFromId(nodeId, {
                            msgcaptura: msgCaptura ? msgCaptura.value : '',
                            acaosalvar: acaoSalvar ? acaoSalvar.value : '',
                            msgerrada: msgErrada ? msgErrada.value : ''
                        });
                        break;
                        
                    case 'condition':
                        const conditionInput = nodeElement.querySelector('[df-condition]');
                        if (conditionInput) {
                            this.editor.updateNodeDataFromId(nodeId, {
                                condition: conditionInput.value
                            });
                        }
                        break;
                }
            });
            
            console.log('[ChatbotFlow] ✅ 所有节点数据已更新');
        } catch (error) {
            console.error('[ChatbotFlow] ❌ 更新节点数据失败:', error);
        }
    }

    /**
     * 加载流程
     */
    async loadFlow() {
        try {
            if (!this.editor) {
                throw new Error(getChatbotFlowText('editorNotInitialized'));
            }

            const result = await window.chatbotFlowStorage.loadFlow();
            
            // 调试：检查加载的数据
            console.log('[ChatbotFlow] 📥 加载结果:', result);
            console.log('[ChatbotFlow] 📥 来源:', result.source);

            if (result.success && result.data && result.data.drawflow) {
                // 调试：检查原始数据结构
                const rawNodeCount = Object.keys(result.data.drawflow?.drawflow?.Home?.data || {}).length;
                console.log('[ChatbotFlow] 📥 原始数据节点数:', rawNodeCount);
                
                // 验证并清理流程数据
                const cleanedData = this.validateAndCleanFlowData(result.data.drawflow);
                
                if (cleanedData) {
                    // 调试：检查清理后的数据
                    const cleanedNodeCount = Object.keys(cleanedData?.drawflow?.Home?.data || {}).length;
                    console.log('[ChatbotFlow] 📥 清理后节点数:', cleanedNodeCount);
                    
                    try {
                        // 先清空编辑器，避免残留状态
                        this.editor.clear();
                        
                        // 导入数据
                        this.editor.import(cleanedData);
                        
                        // 静默加载，不显示提示（避免遮挡关闭按钮）
                        if (result.source === 'local') {
                            console.log('[ChatbotFlow] ✅ Flow已从本地存储加载');
                        } else if (result.source === 'server') {
                            console.log('[ChatbotFlow] ✅ Flow已从服务器加载');
                        }
                    } catch (importError) {
                        console.error('[ChatbotFlow] 导入流程数据失败:', importError);
                        // 导入失败时清空并使用空白画布
                        this.editor.clear();
                        console.warn('[ChatbotFlow] ⚠️ 导入失败，使用空白画布');
                    }
                } else {
                    console.warn('[ChatbotFlow] ⚠️ 流程数据无效，使用空白画布');
                }
            }

        } catch (error) {
            console.error('[ChatbotFlow] Load error:', error);
            // 加载错误时才显示提示
            if (typeof toastr !== 'undefined') {
                toastr.options.positionClass = 'toast-bottom-right';
                toastr.error(getChatbotFlowText('loadError'));
            }
        }
    }
    
    /**
     * 验证并清理流程数据
     * @param {Object} flowData - 原始流程数据
     * @returns {Object|null} 清理后的数据，或null表示数据无效
     */
    validateAndCleanFlowData(flowData) {
        try {
            // 检查基本结构
            if (!flowData || typeof flowData !== 'object') {
                console.warn('[ChatbotFlow] 流程数据为空或格式错误');
                return null;
            }
            
            // 检查drawflow结构
            if (!flowData.drawflow || typeof flowData.drawflow !== 'object') {
                console.warn('[ChatbotFlow] 缺少drawflow字段');
                return null;
            }
            
            // 检查Home模块
            if (!flowData.drawflow.Home) {
                console.warn('[ChatbotFlow] 缺少Home模块，创建空模块');
                flowData.drawflow.Home = { data: {} };
            }
            
            // 获取节点数据
            const homeData = flowData.drawflow.Home.data || {};
            const validNodeIds = new Set(Object.keys(homeData));
            
            // 验证每个节点
            for (const nodeId in homeData) {
                const node = homeData[nodeId];
                
                // 检查节点基本属性
                if (!node || typeof node !== 'object') {
                    console.warn(`[ChatbotFlow] 节点 ${nodeId} 无效，删除`);
                    delete homeData[nodeId];
                    validNodeIds.delete(nodeId);
                    continue;
                }
                
                // 确保节点有必要的位置属性
                if (typeof node.pos_x !== 'number') node.pos_x = 100;
                if (typeof node.pos_y !== 'number') node.pos_y = 100;
                
                // 清理无效的输出连接
                if (node.outputs) {
                    for (const outputKey in node.outputs) {
                        const output = node.outputs[outputKey];
                        if (output && output.connections) {
                            output.connections = output.connections.filter(conn => {
                                const targetExists = validNodeIds.has(String(conn.node));
                                if (!targetExists) {
                                    console.warn(`[ChatbotFlow] 节点 ${nodeId} 的连接指向不存在的节点 ${conn.node}，删除`);
                                }
                                return targetExists;
                            });
                        }
                    }
                }
                
                // 清理无效的输入连接
                if (node.inputs) {
                    for (const inputKey in node.inputs) {
                        const input = node.inputs[inputKey];
                        if (input && input.connections) {
                            input.connections = input.connections.filter(conn => {
                                const sourceExists = validNodeIds.has(String(conn.node));
                                if (!sourceExists) {
                                    console.warn(`[ChatbotFlow] 节点 ${nodeId} 的输入来自不存在的节点 ${conn.node}，删除`);
                                }
                                return sourceExists;
                            });
                        }
                    }
                }
            }
            
            console.log(`[ChatbotFlow] 数据验证完成，有效节点数: ${validNodeIds.size}`);
            return flowData;
            
        } catch (error) {
            console.error('[ChatbotFlow] 验证流程数据时出错:', error);
            return null;
        }
    }

    /**
     * 删除流程
     */
    async deleteFlow() {
        try {
            const result = await window.chatbotFlowStorage.deleteFlow();
            
            if (result) {
                this.editor.clearModuleSelected();
                toastr.success(getChatbotFlowText('flowDeleted'));
            }

        } catch (error) {
            console.error('[ChatbotFlow] Delete error:', error);
            toastr.error(getChatbotFlowText('deleteFlowError'));
        }
    }

    /**
     * 缩小
     */
    zoomOut() {
        this.editor.zoom_out();
        this.zoom = this.editor.zoom;
    }

    /**
     * 重置缩放
     */
    zoomReset() {
        this.editor.zoom_reset();
        this.zoom = 1;
    }

    /**
     * 放大
     */
    zoomIn() {
        this.editor.zoom_in();
        this.zoom = this.editor.zoom;
    }

    /**
     * 切换锁定状态
     */
    toggleLock() {
        if (!this.editor) return;
        
        this.isLocked = !this.isLocked;
        
        const lockIcon = document.getElementById('lock');
        const unlockIcon = document.getElementById('unlock');
        
        if (this.isLocked) {
            this.editor.editor_mode = 'fixed';
            if (lockIcon) lockIcon.style.display = 'block';
            if (unlockIcon) unlockIcon.style.display = 'none';
        } else {
            this.editor.editor_mode = 'edit';
            if (lockIcon) lockIcon.style.display = 'none';
            if (unlockIcon) unlockIcon.style.display = 'block';
        }
    }

    /**
     * 关闭编辑器
     */
    close() {
        console.log('[ChatbotFlow] 关闭编辑器');
        
        // 关闭 Alertify 对话框
        if (typeof alertify !== 'undefined') {
            alertify.closeAll();
        }
        
        // 移除容器（降级方案）
        if (this.container) {
            this.container.remove();
            this.container = null;
        }
        
        this.editor = null;
        this.nodesManager = null;
        this.isOpen = false;  // 重置标志，允许再次打开
    }
}

// 创建全局实例
if (typeof window !== 'undefined') {
    window.chatbotFlowUI = new ChatbotFlowUI();
    window.ChatbotFlowUI = ChatbotFlowUI;
}

