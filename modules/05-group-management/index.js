/**
 * WhatsUp+ Tools for Groups Module - Main Entry
 * 群组工具模块主入口文件
 * 
 * 一比一复刻原版 Tools for Groups 功能
 */

// 检查组件是否已加载
function checkToolsForGroupsComponents() {
    // 由于所有组件都通过 manifest.json 预加载，这里只需要检查是否存在
    if (typeof ToolsForGroups === 'undefined') {
        console.error('❌ ToolsForGroups class not found - check manifest.json loading order');
        return false;
    }
    
    console.log('✅ All Tools for Groups components are available');
    return true;
}

// 主模块类
class ToolsForGroupsModule {
    constructor() {
        this.instance = null;
        this.isLoaded = false;
    }
    
    /**
     * 初始化模块
     */
    async init() {
        try {
            console.log('🚀 Initializing Tools for Groups module...');
            
            // 检查是否已经加载
            if (this.isLoaded && this.instance) {
                console.log('⚠️ Tools for Groups module already loaded');
                return this.instance;
            }
            
            // 检查环境
            if (!this.checkEnvironment()) {
                throw new Error('Environment check failed');
            }
            
            // 检查组件是否已加载
            if (!checkToolsForGroupsComponents()) {
                throw new Error('Tools for Groups components not available');
            }
            
            // 检查 ToolsForGroups 类是否可用
            if (typeof ToolsForGroups === 'undefined') {
                throw new Error('ToolsForGroups class not available after loading');
            }
            
            // 创建实例
            this.instance = new ToolsForGroups();
            
            // 初始化实例
            await this.instance.init();
            
            // 暴露到全局作用域
            window.ToolsForGroupsInstance = this.instance;
            
            this.isLoaded = true;
            
            console.log('✅ Tools for Groups module initialized successfully');
            
            // 触发初始化完成事件
            document.dispatchEvent(new CustomEvent('toolsForGroupsReady', {
                detail: { instance: this.instance }
            }));
            
            return this.instance;
            
        } catch (error) {
            console.error('❌ Failed to initialize Tools for Groups module:', error);
            throw error;
        }
    }
    
    /**
     * 检查环境
     */
    checkEnvironment() {
        // 检查 Chrome 扩展环境
        if (typeof chrome === 'undefined' || !chrome.runtime) {
            console.error('❌ Chrome extension environment not available');
            return false;
        }
        
        // 检查基本依赖
        const dependencies = ['alertify', 'Swal', 'toastr'];
        for (const dep of dependencies) {
            if (typeof window[dep] === 'undefined') {
                console.warn(`⚠️ Dependency ${dep} not available, will try to continue`);
            }
        }
        
        return true;
    }
    
    /**
     * 显示群组工具界面
     */
    show() {
        if (!this.isLoaded || !this.instance) {
            console.error('❌ Tools for Groups module not initialized');
            return;
        }
        
        return this.instance.show();
    }
    
    /**
     * 获取模块实例
     */
    getInstance() {
        return this.instance;
    }
    
    /**
     * 获取模块状态
     */
    getStatus() {
        return {
            isLoaded: this.isLoaded,
            hasInstance: !!this.instance,
            instanceStatus: this.instance ? this.instance.getStatus() : null
        };
    }
    
    /**
     * 清理模块
     */
    cleanup() {
        if (this.instance) {
            this.instance.cleanup();
        }
    }
    
    /**
     * 销毁模块
     */
    destroy() {
        console.log('💥 Destroying Tools for Groups module...');
        
        if (this.instance) {
            this.instance.destroy();
            this.instance = null;
        }
        
        this.isLoaded = false;
        
        // 清理全局引用
        if (window.ToolsForGroupsInstance) {
            delete window.ToolsForGroupsInstance;
        }
        
        console.log('✅ Tools for Groups module destroyed');
    }
}

// 创建单例实例
const toolsForGroupsModule = new ToolsForGroupsModule();

// 导出模块
const ToolsForGroupsExport = {
    /**
     * 初始化模块
     */
    async init() {
        return await toolsForGroupsModule.init();
    },
    
    /**
     * 显示群组工具界面
     */
    show() {
        return toolsForGroupsModule.show();
    },
    
    /**
     * 获取模块实例
     */
    getInstance() {
        return toolsForGroupsModule.getInstance();
    },
    
    /**
     * 获取模块状态
     */
    getStatus() {
        return toolsForGroupsModule.getStatus();
    },
    
    /**
     * 清理模块
     */
    cleanup() {
        return toolsForGroupsModule.cleanup();
    },
    
    /**
     * 销毁模块
     */
    destroy() {
        return toolsForGroupsModule.destroy();
    },
    
    /**
     * 检查是否已初始化
     */
    get isInitialized() {
        return toolsForGroupsModule.isLoaded;
    }
};

// 暴露到全局作用域
window.ToolsForGroupsModule = ToolsForGroupsExport;

// 群组成员导出功能
window.ExportGroupMembers = {
    show: function() {
        console.log('[ExportGroupMembers] show() 调用');
        if (window.groupMemberExporter) {
            window.groupMemberExporter.showExportDialog();
        } else {
            console.error('[ExportGroupMembers] groupMemberExporter 未加载');
            if (typeof toastr !== 'undefined') {
                toastr.error('导出功能未加载，请刷新页面');
            }
        }
    },
    
    // 直接导出指定群组的成员（API方式）
    exportByGroupId: async function(groupId, options = {}) {
        if (window.groupMemberExporter) {
            return await window.groupMemberExporter.exportMembers([groupId], options);
        }
        throw new Error('groupMemberExporter 未加载');
    },
    
    // 获取群组成员（不导出，仅返回数据）
    getMembers: async function(groupId, includePast = false) {
        if (!window.groupMemberExporter) {
            throw new Error('groupMemberExporter 未加载');
        }
        
        const exporter = window.groupMemberExporter;
        const current = await exporter.getGroupParticipants(groupId);
        
        if (includePast) {
            const past = await exporter.getPastParticipants(groupId);
            return { current, past };
        }
        
        return { current };
    }
};

console.log('[GroupManagement] ✅ ExportGroupMembers 已注册');

// 立即初始化并暴露（关键！）
if (typeof ToolsForGroups !== 'undefined') {
    console.log('[GroupManagement] ✅ ToolsForGroups 类已加载，暴露到全局');
    window.ToolsForGroups = {
        show: function() {
            console.log('[ToolsForGroups] show() 调用');
            // 调用主类的方法
            if (window.toolsForGroupsInstance) {
                window.toolsForGroupsInstance.show();
            } else {
                console.log('[ToolsForGroups] 创建实例...');
                window.toolsForGroupsInstance = new ToolsForGroups();
                window.toolsForGroupsInstance.init().then(() => {
                    window.toolsForGroupsInstance.show();
                });
            }
        }
    };
    
    window.SingleLinkForGroups = {
        show: function() {
            console.log('[SingleLinkForGroups] show() 调用');
            // 群组单链接功能也在同一模块中
            if (window.toolsForGroupsInstance) {
                // 实例已存在，直接调用
                if (typeof window.toolsForGroupsInstance.showSingleLink === 'function') {
                    window.toolsForGroupsInstance.showSingleLink();
                } else {
                    console.error('[SingleLinkForGroups] showSingleLink 方法不存在');
                    toastr.error('功能暂不可用，请刷新页面');
                }
            } else {
                // 实例不存在，创建实例并调用
                console.log('[SingleLinkForGroups] 创建 ToolsForGroups 实例...');
                window.toolsForGroupsInstance = new ToolsForGroups();
                window.toolsForGroupsInstance.init().then(() => {
                    if (typeof window.toolsForGroupsInstance.showSingleLink === 'function') {
                        window.toolsForGroupsInstance.showSingleLink();
                    } else {
                        console.error('[SingleLinkForGroups] showSingleLink 方法不存在');
                        toastr.error('功能暂不可用，请刷新页面');
                    }
                }).catch(error => {
                    console.error('[SingleLinkForGroups] 初始化失败:', error);
                    toastr.error('初始化失败: ' + error.message);
                });
            }
        }
    };
    
    console.log('[GroupManagement] ✅ ToolsForGroups 和 SingleLinkForGroups 已注册');
} else {
    console.error('[GroupManagement] ❌ ToolsForGroups 类未找到');
}
