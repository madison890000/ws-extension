/**
 * WhatsUp+ 扩展构建脚本
 * 将代码复制到 dist 目录并进行混淆
 */

const fs = require('fs');
const path = require('path');

// 尝试加载 javascript-obfuscator
let JavaScriptObfuscator;
try {
    JavaScriptObfuscator = require('javascript-obfuscator');
} catch (e) {
    console.log('⚠️  javascript-obfuscator 未安装，将使用基本压缩');
    console.log('   运行: npm install javascript-obfuscator');
    JavaScriptObfuscator = null;
}

// 配置
const config = {
    srcDir: __dirname,
    distDir: path.join(__dirname, 'dist'),
    
    // 要复制的目录
    copyDirs: ['js', 'modules', 'css', 'html', 'img', 'images', 'icons', 'lib', 'vendor', 'fonts', '_locales'],
    
    // 要复制的根文件
    copyFiles: ['manifest.json', 'popup.html', 'options.html', 'integration-example.html'],
    
    // 不混淆的文件（第三方库 + 有运行时问题的文件）
    skipObfuscation: [
        'vendor', 'node_modules',
        'js\\public',  // 第三方库目录 (Windows路径)
        'js/public',   // 第三方库目录 (Unix路径)
        'jquery', 'bootstrap', 'sweetalert', 'alertify', 'toastr',
        'apexcharts', 'dropzone', 'flatpickr', 'selectize', 'xlsx',
        '.min.js',
        // 所有 locales.js 文件（混淆后字符串处理会出问题）
        'locales.js',
        // 工具文件（混淆后 charAt 等方法调用失败）
        'tools-for-groups-utils.js',
        'tools-for-groups-methods.js',
        'tools-for-groups.js'
    ],
    
    // 混淆配置 (中等强度，平衡安全性和性能)
    obfuscatorOptions: {
        compact: true,
        controlFlowFlattening: true,
        controlFlowFlatteningThreshold: 0.5,
        deadCodeInjection: false,
        debugProtection: false,
        disableConsoleOutput: false,
        identifierNamesGenerator: 'hexadecimal',
        log: false,
        numbersToExpressions: false,
        renameGlobals: false,
        selfDefending: false,
        simplify: true,
        splitStrings: false,
        // splitStringsChunkLength: 10,  // 删除此行 (因为splitStrings已禁用)
        stringArray: false,
        stringArrayCallsTransform: false,
        stringArrayEncoding: [],
        stringArrayIndexShift: false,
        stringArrayRotate: false,
        stringArrayShuffle: false,
        stringArrayWrappersCount: 0,
        stringArrayWrappersChainedCalls: false,
        // stringArrayWrappersParametersMaxCount: 4,   // 删除此行 (因为包装器已禁用)
        // stringArrayWrappersType: 'function',
        stringArrayThreshold: 0,
        transformObjectKeys: false,
        unicodeEscapeSequence: true
    }
};

// 统计信息
let stats = {
    copied: 0,
    obfuscated: 0,
    skipped: 0,
    errors: 0
};

/**
 * 清空并创建目录
 */
function ensureDir(dir) {
    if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true });
    }
    fs.mkdirSync(dir, { recursive: true });
}

/**
 * 检查是否应该跳过混淆
 */
function shouldSkipObfuscation(filePath) {
    const relativePath = filePath.replace(config.srcDir, '').toLowerCase();
    return config.skipObfuscation.some(pattern => relativePath.includes(pattern.toLowerCase()));
}

/**
 * 混淆 JavaScript 代码
 */
function obfuscateCode(code, filePath) {
    if (!JavaScriptObfuscator) {
        return code; // 没有混淆器，返回原代码
    }
    
    try {
        const result = JavaScriptObfuscator.obfuscate(code, config.obfuscatorOptions);
        return result.getObfuscatedCode();
    } catch (error) {
        console.error(`   ❌ 混淆失败: ${path.basename(filePath)} - ${error.message}`);
        stats.errors++;
        return code; // 失败时返回原代码
    }
}

/**
 * 复制并处理文件
 */
function processFile(srcPath, destPath) {
    const ext = path.extname(srcPath).toLowerCase();
    const fileName = path.basename(srcPath);
    
    // 确保目标目录存在
    const destDir = path.dirname(destPath);
    if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
    }
    
    // 读取文件
    let content;
    try {
        content = fs.readFileSync(srcPath);
    } catch (error) {
        console.error(`   ❌ 读取失败: ${fileName}`);
        stats.errors++;
        return;
    }
    
    // 处理 JavaScript 文件
    if (ext === '.js' && JavaScriptObfuscator) {
        if (shouldSkipObfuscation(srcPath)) {
            fs.writeFileSync(destPath, content);
            stats.skipped++;
            console.log(`   ⏭️  跳过: ${fileName}`);
        } else {
            const obfuscated = obfuscateCode(content.toString('utf8'), srcPath);
            fs.writeFileSync(destPath, obfuscated);
            stats.obfuscated++;
            console.log(`   🔒 混淆: ${fileName}`);
        }
    } else {
        // 直接复制其他文件
        fs.writeFileSync(destPath, content);
        stats.copied++;
    }
}

/**
 * 递归复制目录
 */
function copyDirectory(srcDir, destDir) {
    if (!fs.existsSync(srcDir)) {
        return;
    }
    
    const items = fs.readdirSync(srcDir);
    
    for (const item of items) {
        // 跳过 node_modules 和 dist
        if (item === 'node_modules' || item === 'dist' || item === '.git') {
            continue;
        }
        
        const srcPath = path.join(srcDir, item);
        const destPath = path.join(destDir, item);
        const stat = fs.statSync(srcPath);
        
        if (stat.isDirectory()) {
            copyDirectory(srcPath, destPath);
        } else {
            processFile(srcPath, destPath);
        }
    }
}

/**
 * 主构建流程
 */
async function build() {
    console.log('🚀 WhatsUp+ 构建开始...\n');
    
    // 1. 清空并创建 dist 目录
    console.log('📁 准备输出目录...');
    ensureDir(config.distDir);
    
    // 2. 复制根文件
    console.log('\n📄 复制根文件...');
    for (const file of config.copyFiles) {
        const srcPath = path.join(config.srcDir, file);
        const destPath = path.join(config.distDir, file);
        if (fs.existsSync(srcPath)) {
            processFile(srcPath, destPath);
        }
    }
    
    // 3. 复制并处理目录
    for (const dir of config.copyDirs) {
        const srcPath = path.join(config.srcDir, dir);
        if (fs.existsSync(srcPath)) {
            console.log(`\n📂 处理目录: ${dir}/`);
            copyDirectory(srcPath, path.join(config.distDir, dir));
        }
    }
    
    // 4. 输出统计
    console.log('\n' + '='.repeat(50));
    console.log('✅ 构建完成!\n');
    console.log(`   📊 统计:`);
    console.log(`      🔒 混淆: ${stats.obfuscated} 个文件`);
    console.log(`      ⏭️  跳过: ${stats.skipped} 个文件`);
    console.log(`      📄 复制: ${stats.copied} 个文件`);
    if (stats.errors > 0) {
        console.log(`      ❌ 错误: ${stats.errors} 个文件`);
    }
    console.log(`\n   📁 输出目录: ${config.distDir}`);
    console.log('='.repeat(50));
}

// 运行构建
build().catch(err => {
    console.error('构建失败:', err);
    process.exit(1);
});
