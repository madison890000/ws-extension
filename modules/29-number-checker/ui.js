/**
 * 29-number-checker - 号码检测UI
 */

(function(window) {
    'use strict';

    window.NumberCheckerUI = {
        dialog: null,
        dropzone: null,
        numbers: [],
        isResultPage: false, // 标记是否在结果页面

        /**
         * 初始化
         */
        init() {
            this.bindEvents();
        },

        /**
         * 绑定事件
         */
        bindEvents() {
            window.addEventListener('numberChecker:checkingStarted', (e) => this.onCheckingStarted(e.detail));
            window.addEventListener('numberChecker:numberChecked', (e) => this.onNumberChecked(e.detail));
            window.addEventListener('numberChecker:checkingCompleted', (e) => this.onCheckingCompleted(e.detail));
            window.addEventListener('numberChecker:checkingPaused', () => this.onCheckingPaused());
            window.addEventListener('numberChecker:checkingResumed', () => this.onCheckingResumed());
            window.addEventListener('numberChecker:checkingStopped', (e) => this.onCheckingStopped(e.detail));
        },

        /**
         * 显示界面
         */
        show() {
            // 检查是否有正在进行的检测
            if (NumberCheckerCore && NumberCheckerCore.isChecking) {
                this.showProgressOnly();
                return;
            }

            this.cleanup();
            const html = this.buildDialogHTML();

            const modalOverlay = document.createElement('div');
            modalOverlay.id = 'numberCheckerModalOverlay';
            modalOverlay.className = 'number-checker-modal-overlay';
            modalOverlay.innerHTML = html;

            document.body.appendChild(modalOverlay);
            this.dialog = modalOverlay;

            setTimeout(() => {
                this.bindUIEvents();
                this.initDropzone();
            }, 100);
        },

        /**
         * 构建对话框HTML
         */
        buildDialogHTML() {
            return `
<style>
.number-checker-modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 999999;
    padding: 20px;
}

.number-checker-modal {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    width: 100%;
    max-width: 700px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
}

.number-checker-header {
    padding: 20px 24px;
    border-bottom: 1px solid #e9ecef;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.number-checker-title {
    font-size: 18px;
    font-weight: 600;
    color: #2c3e50;
    display: flex;
    align-items: center;
    gap: 10px;
}

.number-checker-title i {
    color: #007bff;
    font-size: 24px;
}

.number-checker-close {
    background: none;
    border: none;
    font-size: 24px;
    color: #6c757d;
    cursor: pointer;
    padding: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
}

.number-checker-close:hover {
    background: #f8f9fa;
    color: #dc3545;
}

.number-checker-body {
    padding: 24px;
    overflow-y: auto;
    flex: 1;
}

.number-checker-footer {
    padding: 16px 24px;
    border-top: 1px solid #e9ecef;
    display: flex;
    gap: 12px;
    justify-content: flex-end;
}

.number-checker-section {
    margin-bottom: 20px;
}

.number-checker-section-title {
    font-size: 14px;
    font-weight: 600;
    color: #495057;
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    gap: 8px;
}

.number-checker-section-title i {
    color: #007bff;
}

.number-checker-textarea {
    width: 100%;
    min-height: 120px;
    padding: 12px;
    border: 2px solid #e9ecef;
    border-radius: 8px;
    font-size: 14px;
    resize: vertical;
}

.number-checker-textarea:focus {
    border-color: #007bff;
    outline: none;
}

.number-checker-dropzone {
    border: 3px dashed #007bff;
    border-radius: 12px;
    padding: 30px 20px;
    text-align: center;
    background: #f8f9fa;
    cursor: pointer;
    transition: all 0.3s ease;
}

.number-checker-dropzone:hover {
    background: #e9ecef;
    border-color: #0056b3;
}

.number-checker-dropzone i {
    font-size: 40px;
    color: #007bff;
    margin-bottom: 10px;
}

.number-checker-interval {
    display: flex;
    align-items: center;
    gap: 15px;
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
}

.number-checker-interval label {
    font-weight: 500;
    white-space: nowrap;
}

.number-checker-interval input {
    width: 100px;
    padding: 8px 12px;
    border: 2px solid #e9ecef;
    border-radius: 6px;
    text-align: center;
}

.number-checker-interval input:focus {
    border-color: #007bff;
    outline: none;
}

.number-checker-btn {
    padding: 10px 20px;
    font-size: 14px;
    font-weight: 500;
    border-radius: 8px;
    border: none;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition: all 0.2s ease;
}

.number-checker-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.number-checker-btn-primary {
    background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
    color: white;
}

.number-checker-btn-secondary {
    background: linear-gradient(135deg, #6c757d 0%, #545b62 100%);
    color: white;
}

.number-checker-btn-success {
    background: linear-gradient(135deg, #28a745 0%, #1e7e34 100%);
    color: white;
}

.number-checker-btn-danger {
    background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
    color: white;
}

/* 进度区域 */
.number-checker-progress {
    display: none;
}

.number-checker-progress-bar {
    height: 24px;
    background: #e9ecef;
    border-radius: 12px;
    overflow: hidden;
    margin-bottom: 15px;
}

.number-checker-progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #007bff 0%, #0056b3 100%);
    transition: width 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-weight: 600;
    font-size: 12px;
}

.number-checker-stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin-bottom: 15px;
}

.number-checker-stat {
    text-align: center;
    padding: 12px;
    background: #f8f9fa;
    border-radius: 8px;
}

.number-checker-stat-value {
    font-size: 24px;
    font-weight: 700;
    color: #2c3e50;
}

.number-checker-stat-label {
    font-size: 12px;
    color: #6c757d;
}

.number-checker-stat.registered .number-checker-stat-value { color: #28a745; }
.number-checker-stat.not-registered .number-checker-stat-value { color: #dc3545; }
.number-checker-stat.business .number-checker-stat-value { color: #007bff; }

.number-checker-current {
    padding: 10px 15px;
    background: #e3f2fd;
    border-radius: 8px;
    font-size: 13px;
    margin-bottom: 15px;
}

.number-checker-results {
    max-height: 200px;
    overflow-y: auto;
    border: 1px solid #e9ecef;
    border-radius: 8px;
}

.number-checker-result-item {
    display: flex;
    align-items: center;
    padding: 8px 12px;
    border-bottom: 1px solid #e9ecef;
    font-size: 13px;
}

.number-checker-result-item:last-child {
    border-bottom: none;
}

.number-checker-result-item.registered {
    background: #d4edda;
}

.number-checker-result-item.not-registered {
    background: #f8d7da;
}

.number-checker-result-number {
    flex: 1;
}

.number-checker-result-status {
    font-weight: 500;
}

.number-checker-result-status.yes { color: #28a745; }
.number-checker-result-status.no { color: #dc3545; }
</style>

<div class="number-checker-modal">
    <div class="number-checker-header">
        <div class="number-checker-title">
            <i class="mdi mdi-phone-check"></i>
            号码检测
        </div>
        <button class="number-checker-close" id="numberCheckerClose">
            <i class="mdi mdi-close"></i>
        </button>
    </div>

    <div class="number-checker-body">
        <!-- 输入区域 -->
        <div id="numberCheckerInput">
            <div class="number-checker-section">
                <div class="number-checker-section-title">
                    <i class="mdi mdi-keyboard"></i> 手动输入号码
                </div>
                <textarea class="number-checker-textarea" id="numberCheckerNumbers" 
                    placeholder="每行输入一个号码，例如：&#10;8613800138000&#10;5511999999999&#10;+1234567890"></textarea>
            </div>

            <div class="number-checker-section">
                <div class="number-checker-section-title">
                    <i class="mdi mdi-file-excel"></i> 或从Excel导入
                </div>
                <div class="number-checker-dropzone" id="numberCheckerDropzone">
                    <i class="mdi mdi-cloud-upload"></i>
                    <div>拖放Excel文件到这里或点击选择</div>
                    <small style="color: #6c757d;">支持 .xlsx, .xls 格式</small>
                </div>
                <input type="file" id="numberCheckerFileInput" accept=".xlsx,.xls" style="display:none;">
            </div>

            <div class="number-checker-section">
                <div class="number-checker-section-title">
                    <i class="mdi mdi-timer-outline"></i> 检测设置
                </div>
                <div class="number-checker-interval">
                    <label>检测间隔：</label>
                    <input type="number" id="numberCheckerInterval" value="1000" min="500" max="10000" step="100">
                    <span>毫秒 (建议 1000-3000ms)</span>
                </div>
            </div>
        </div>

        <!-- 进度区域 -->
        <div id="numberCheckerProgress" class="number-checker-progress">
            <div class="number-checker-stats">
                <div class="number-checker-stat">
                    <div class="number-checker-stat-value" id="ncStatTotal">0</div>
                    <div class="number-checker-stat-label">总数</div>
                </div>
                <div class="number-checker-stat registered">
                    <div class="number-checker-stat-value" id="ncStatRegistered">0</div>
                    <div class="number-checker-stat-label">已注册</div>
                </div>
                <div class="number-checker-stat not-registered">
                    <div class="number-checker-stat-value" id="ncStatNotRegistered">0</div>
                    <div class="number-checker-stat-label">未注册</div>
                </div>
                <div class="number-checker-stat business">
                    <div class="number-checker-stat-value" id="ncStatBusiness">0</div>
                    <div class="number-checker-stat-label">商业账号</div>
                </div>
            </div>

            <div class="number-checker-progress-bar">
                <div class="number-checker-progress-fill" id="ncProgressBar" style="width: 0%">0%</div>
            </div>

            <div class="number-checker-current" id="ncCurrentNumber">
                准备开始检测...
            </div>

            <div class="number-checker-results" id="ncResults"></div>
        </div>
    </div>

    <div class="number-checker-footer">
        <button class="number-checker-btn number-checker-btn-secondary" id="numberCheckerCancel">
            <i class="mdi mdi-close"></i> 取消
        </button>
        <button class="number-checker-btn number-checker-btn-success" id="numberCheckerExport" style="display:none;">
            <i class="mdi mdi-download"></i> 导出结果
        </button>
        <button class="number-checker-btn number-checker-btn-primary" id="numberCheckerStart">
            <i class="mdi mdi-play"></i> 开始检测
        </button>
    </div>
</div>`;
        },

        /**
         * 绑定UI事件
         */
        bindUIEvents() {
            // 关闭按钮
            document.getElementById('numberCheckerClose')?.addEventListener('click', () => {
                if (NumberCheckerCore.isChecking) {
                    Swal.fire({
                        title: '确认关闭',
                        text: '检测正在进行中，关闭后将停止检测。',
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonText: '关闭',
                        cancelButtonText: '取消'
                    }).then(result => {
                        if (result.isConfirmed) {
                            NumberCheckerCore.stopChecking();
                            this.cleanup();
                        }
                    });
                } else {
                    this.cleanup();
                }
            });

            // 取消/返回按钮
            document.getElementById('numberCheckerCancel')?.addEventListener('click', () => {
                // 如果在结果页面，点击返回到输入页面
                if (this.isResultPage) {
                    this.resetAndShowInput();
                    return;
                }
                // 如果正在检测，停止检测并返回输入页面
                if (NumberCheckerCore.isChecking) {
                    NumberCheckerCore.stopChecking();
                    this.showInputArea();
                } else {
                    // 在输入页面，关闭弹窗
                    this.cleanup();
                }
            });

            // 开始/重新检测按钮
            document.getElementById('numberCheckerStart')?.addEventListener('click', () => {
                // 如果在结果页面，点击重新检测返回输入页面
                if (this.isResultPage) {
                    this.resetAndShowInput();
                    return;
                }
                // 如果正在检测，切换暂停/继续
                if (NumberCheckerCore.isChecking) {
                    this.togglePause();
                } else {
                    // 开始新的检测
                    this.handleStart();
                }
            });

            // 导出按钮
            document.getElementById('numberCheckerExport')?.addEventListener('click', () => {
                NumberCheckerCore.exportToExcel();
            });

            // 文件选择
            document.getElementById('numberCheckerFileInput')?.addEventListener('change', (e) => {
                this.handleFileSelect(e.target.files[0]);
            });

            // Dropzone点击
            document.getElementById('numberCheckerDropzone')?.addEventListener('click', () => {
                document.getElementById('numberCheckerFileInput')?.click();
            });
        },

        /**
         * 初始化Dropzone
         */
        initDropzone() {
            const dropzone = document.getElementById('numberCheckerDropzone');
            if (!dropzone) return;

            dropzone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = '#28a745';
                dropzone.style.background = '#d4edda';
            });

            dropzone.addEventListener('dragleave', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = '#007bff';
                dropzone.style.background = '#f8f9fa';
            });

            dropzone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropzone.style.borderColor = '#007bff';
                dropzone.style.background = '#f8f9fa';
                
                const file = e.dataTransfer.files[0];
                if (file) {
                    this.handleFileSelect(file);
                }
            });
        },

        /**
         * 处理文件选择
         */
        handleFileSelect(file) {
            if (!file) return;

            const validTypes = [
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'application/vnd.ms-excel'
            ];

            if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls)$/i)) {
                toastr.error('请选择Excel文件 (.xlsx 或 .xls)');
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                    const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

                    // 提取号码（假设第一列是号码）
                    const numbers = [];
                    jsonData.forEach((row, index) => {
                        if (index === 0 && isNaN(row[0])) return; // 跳过表头
                        if (row[0]) {
                            numbers.push(String(row[0]).trim());
                        }
                    });

                    if (numbers.length > 0) {
                        document.getElementById('numberCheckerNumbers').value = numbers.join('\n');
                        toastr.success(`已导入 ${numbers.length} 个号码`);
                    } else {
                        toastr.warning('未找到有效号码');
                    }
                } catch (error) {
                    console.error('[NumberChecker] 解析Excel失败:', error);
                    toastr.error('解析Excel文件失败');
                }
            };
            reader.readAsArrayBuffer(file);
        },

        /**
         * 处理开始检测
         */
        async handleStart() {
            const textarea = document.getElementById('numberCheckerNumbers');
            const intervalInput = document.getElementById('numberCheckerInterval');
            
            const text = textarea?.value?.trim();
            if (!text) {
                toastr.warning('请输入要检测的号码');
                return;
            }

            // 解析号码
            const numbers = text.split('\n')
                .map(n => n.trim())
                .filter(n => n && n.length > 5);

            if (numbers.length === 0) {
                toastr.warning('未找到有效号码');
                return;
            }

            const interval = parseInt(intervalInput?.value) || 1000;
            
            // 显示进度区域
            this.showProgressArea();
            
            // 更新按钮外观（逻辑由 addEventListener 统一处理）
            const startBtn = document.getElementById('numberCheckerStart');
            if (startBtn) {
                startBtn.innerHTML = '<i class="mdi mdi-pause"></i> 暂停';
            }

            // 开始检测
            await NumberCheckerCore.startChecking(numbers, interval);
        },

        /**
         * 切换暂停/继续
         */
        togglePause() {
            const startBtn = document.getElementById('numberCheckerStart');
            
            if (NumberCheckerCore.isPaused) {
                NumberCheckerCore.resumeChecking();
                startBtn.innerHTML = '<i class="mdi mdi-pause"></i> 暂停';
            } else {
                NumberCheckerCore.pauseChecking();
                startBtn.innerHTML = '<i class="mdi mdi-play"></i> 继续';
            }
        },

        /**
         * 显示进度区域
         */
        showProgressArea() {
            const inputArea = document.getElementById('numberCheckerInput');
            const progressArea = document.getElementById('numberCheckerProgress');
            if (inputArea) inputArea.style.display = 'none';
            if (progressArea) progressArea.style.display = 'block';
        },

        /**
         * 显示输入区域
         */
        showInputArea() {
            // 重置结果页面标记
            this.isResultPage = false;
            
            const inputArea = document.getElementById('numberCheckerInput');
            const progressArea = document.getElementById('numberCheckerProgress');
            const startBtn = document.getElementById('numberCheckerStart');
            const exportBtn = document.getElementById('numberCheckerExport');
            const cancelBtn = document.getElementById('numberCheckerCancel');
            
            if (inputArea) inputArea.style.display = 'block';
            if (progressArea) progressArea.style.display = 'none';
            
            // 恢复按钮外观（逻辑由 addEventListener 统一处理）
            if (startBtn) {
                startBtn.innerHTML = '<i class="mdi mdi-play"></i> 开始检测';
            }
            
            if (exportBtn) exportBtn.style.display = 'none';
            
            // 恢复取消按钮外观
            if (cancelBtn) {
                cancelBtn.innerHTML = '<i class="mdi mdi-close"></i> 取消';
            }
        },

        /**
         * 重置并返回输入页面
         */
        resetAndShowInput() {
            // 重置进度区域的统计数据（添加空值检查）
            const statTotal = document.getElementById('ncStatTotal');
            const statRegistered = document.getElementById('ncStatRegistered');
            const statNotRegistered = document.getElementById('ncStatNotRegistered');
            const statBusiness = document.getElementById('ncStatBusiness');
            const progressBar = document.getElementById('ncProgressBar');
            const currentNumber = document.getElementById('ncCurrentNumber');
            const results = document.getElementById('ncResults');
            
            if (statTotal) statTotal.textContent = '0';
            if (statRegistered) statRegistered.textContent = '0';
            if (statNotRegistered) statNotRegistered.textContent = '0';
            if (statBusiness) statBusiness.textContent = '0';
            if (progressBar) {
                progressBar.style.width = '0%';
                progressBar.textContent = '0%';
            }
            if (currentNumber) currentNumber.innerHTML = '准备开始检测...';
            if (results) results.innerHTML = '';
            
            // 显示输入区域
            this.showInputArea();
        },

        /**
         * 检测开始回调
         */
        onCheckingStarted(data) {
            document.getElementById('ncStatTotal').textContent = data.total;
            document.getElementById('ncResults').innerHTML = '';
        },

        /**
         * 号码检测完成回调
         */
        onNumberChecked(data) {
            // 更新进度条
            const progressBar = document.getElementById('ncProgressBar');
            progressBar.style.width = data.progress + '%';
            progressBar.textContent = data.progress + '%';

            // 更新统计
            const results = NumberCheckerCore.results;
            const registered = results.filter(r => r.registered).length;
            const notRegistered = results.filter(r => !r.registered).length;
            const business = results.filter(r => r.isBusiness).length;

            document.getElementById('ncStatRegistered').textContent = registered;
            document.getElementById('ncStatNotRegistered').textContent = notRegistered;
            document.getElementById('ncStatBusiness').textContent = business;

            // 更新当前号码
            document.getElementById('ncCurrentNumber').innerHTML = 
                `正在检测: <strong>${data.number}</strong> (${data.index + 1}/${data.total})`;

            // 添加结果项
            const resultsContainer = document.getElementById('ncResults');
            const item = document.createElement('div');
            item.className = `number-checker-result-item ${data.registered ? 'registered' : 'not-registered'}`;
            item.innerHTML = `
                <span class="number-checker-result-number">${data.number}</span>
                <span class="number-checker-result-status ${data.registered ? 'yes' : 'no'}">
                    ${data.registered ? '✓ 已注册' : '✗ 未注册'}
                    ${data.isBusiness ? ' (商业)' : ''}
                </span>
            `;
            resultsContainer.insertBefore(item, resultsContainer.firstChild);
        },

        /**
         * 检测完成回调
         */
        onCheckingCompleted(data) {
            // 标记进入结果页面
            this.isResultPage = true;
            
            const currentNumber = document.getElementById('ncCurrentNumber');
            if (currentNumber) {
                currentNumber.innerHTML = 
                    `<strong style="color: #28a745;">✓ 检测完成！</strong> 共检测 ${data.stats.total} 个号码`;
            }

            // 更新"取消"按钮为"返回"按钮（只改外观，逻辑由 addEventListener 处理）
            const cancelBtn = document.getElementById('numberCheckerCancel');
            if (cancelBtn) {
                cancelBtn.innerHTML = '<i class="mdi mdi-arrow-left"></i> 返回';
            }

            // 更新"开始"按钮为"重新检测"
            const startBtn = document.getElementById('numberCheckerStart');
            if (startBtn) {
                startBtn.innerHTML = '<i class="mdi mdi-refresh"></i> 重新检测';
            }

            // 显示导出按钮
            const exportBtn = document.getElementById('numberCheckerExport');
            if (exportBtn) exportBtn.style.display = 'inline-flex';

            toastr.success(`检测完成！已注册: ${data.stats.registered}, 未注册: ${data.stats.notRegistered}`);
        },

        /**
         * 检测暂停回调
         */
        onCheckingPaused() {
            document.getElementById('ncCurrentNumber').innerHTML += ' <span style="color: #ffc107;">(已暂停)</span>';
        },

        /**
         * 检测继续回调
         */
        onCheckingResumed() {
            // 状态会在下一次检测时更新
        },

        /**
         * 检测停止回调
         */
        onCheckingStopped(data) {
            if (data.results && data.results.length > 0) {
                document.getElementById('numberCheckerExport').style.display = 'inline-flex';
            }
        },

        /**
         * 仅显示进度（恢复正在进行的检测）
         */
        showProgressOnly() {
            this.cleanup();
            const html = this.buildDialogHTML();

            const modalOverlay = document.createElement('div');
            modalOverlay.id = 'numberCheckerModalOverlay';
            modalOverlay.className = 'number-checker-modal-overlay';
            modalOverlay.innerHTML = html;

            document.body.appendChild(modalOverlay);
            this.dialog = modalOverlay;

            setTimeout(() => {
                this.bindUIEvents();
                this.showProgressArea();
                
                // 恢复显示当前状态
                const core = NumberCheckerCore;
                const progress = Math.round((core.currentIndex / core.numbers.length) * 100);
                
                document.getElementById('ncStatTotal').textContent = core.numbers.length;
                document.getElementById('ncProgressBar').style.width = progress + '%';
                document.getElementById('ncProgressBar').textContent = progress + '%';

                const results = core.results;
                document.getElementById('ncStatRegistered').textContent = results.filter(r => r.registered).length;
                document.getElementById('ncStatNotRegistered').textContent = results.filter(r => !r.registered).length;
                document.getElementById('ncStatBusiness').textContent = results.filter(r => r.isBusiness).length;

                // 更新按钮状态
                const startBtn = document.getElementById('numberCheckerStart');
                if (core.isPaused) {
                    startBtn.innerHTML = '<i class="mdi mdi-play"></i> 继续';
                } else {
                    startBtn.innerHTML = '<i class="mdi mdi-pause"></i> 暂停';
                }
                startBtn.onclick = () => this.togglePause();
            }, 100);
        },

        /**
         * 清理
         */
        cleanup() {
            const modal = document.getElementById('numberCheckerModalOverlay');
            if (modal) {
                modal.remove();
            }
            this.dialog = null;
        }
    };

})(window);
