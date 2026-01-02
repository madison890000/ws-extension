# WhatsApp API Service 宝塔部署指南

本指南提供**纯宝塔面板操作**的部署流程，无需使用终端命令。

## 部署架构

采用 **宝塔Node项目 + Nginx** 方案（最简单的生产环境部署）：

- **宝塔Node项目**：自动管理 Node.js 进程，保持服务运行、自动重启、日志管理
- **Nginx**：反向代理，处理 HTTPS、域名访问、静态文件服务

流程：用户请求 → Nginx (443端口) → Node.js (3000端口) → 返回响应

---

## 第一步：安装必要软件

在宝塔面板 **软件商店** 中安装以下软件：

1. **Nginx**（推荐最新版）
2. **MySQL 8.0**

**注意**：无需安装 PM2管理器 或 Node.js版本管理器，宝塔Node项目会自动处理。

---

## 第二步：上传项目文件

### 1. 创建项目目录

在宝塔 **文件** 管理器中：

1. 进入 `/www/wwwroot/` 目录
2. 点击 **新建目录**，命名为 `whatsapp-api`

### 2. 上传项目文件

1. 进入 `/www/wwwroot/whatsapp-api/` 目录
2. 点击 **上传**，上传整个 `whatsapp-api-service` 文件夹的内容
3. 或使用 **远程下载** 功能（如果项目在 Git 仓库）

**注意**：依赖安装将在下一步的Node项目中自动完成，无需手动执行 npm install。

---

## 第三步：配置数据库

### 1. 创建数据库

在宝塔面板 **数据库** 中：

1. 点击 **添加数据库**
2. 填写信息：
   - 数据库名：`whatsapp_api`
   - 用户名：`whatsapp_api`
   - 密码：设置强密码（记住此密码）
   - 访问权限：**本地服务器**
3. 点击 **提交**

### 2. 导入数据库表

1. 点击刚创建的数据库右侧的 **管理** 按钮（进入 phpMyAdmin）
2. 点击顶部 **导入** 标签
3. 点击 **选择文件**，选择项目中的 `src/database/DATABASE-INIT-COMPLETE.sql`
4. 点击页面底部 **执行** 按钮
5. 等待导入完成，显示成功提示

---

## 第四步：配置环境变量

### 1. 创建 .env 文件

在宝塔 **文件** 管理器中：

1. 进入 `/www/wwwroot/whatsapp-api/` 目录
2. 找到 `env.example` 文件，点击右侧 **复制**
3. 将复制的文件重命名为 `.env`
4. 点击 `.env` 文件，选择 **编辑**

### 2. 修改配置内容

将以下内容复制到 `.env` 文件中（替换原有内容）：

```env
# 应用配置
NODE_ENV=production
PORT=3000
APP_NAME=WhatsApp API Service
APP_URL=https://wsapi.your-domain.com

# 数据库配置（填写第三步创建的数据库信息）
DB_HOST=localhost
DB_PORT=3306
DB_NAME=whatsapp_api
DB_USER=whatsapp_api
DB_PASSWORD=你的数据库密码

# JWT 配置（必须修改为随机字符串）
JWT_SECRET=请生成32位以上随机字符串
JWT_EXPIRES_IN=7d


# 加密密钥（必须修改为随机字符串）
ENCRYPTION_KEY=请生成32位十六进制字符串

# OpenAI API（可选，如不使用可留空）
OPENAI_API_KEY=
OPENAI_ORG_ID=

# ElevenLabs API（可选，如不使用可留空）
ELEVENLABS_API_KEY=

# 文件存储
STORAGE_PATH=./storage
MAX_FILE_SIZE=52428800
FILE_CLEANUP_DAYS=30

# 速率限制
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# 日志
LOG_LEVEL=info
LOG_FILE_PATH=./logs
```

### 3. 生成安全密钥

在宝塔 **终端** 中执行以下命令生成随机密钥：

```bash
# 生成 JWT_SECRET（复制输出结果）
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 生成 ENCRYPTION_KEY（复制输出结果）
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

将生成的密钥分别填入 `.env` 文件的 `JWT_SECRET` 和 `ENCRYPTION_KEY` 字段。

---

## 第五步：创建 Node 项目

### 1. 打开 Node 项目管理

在宝塔面板左侧菜单，点击 **Node项目**

### 2. 添加 Node 项目

1. 点击 **添加Node项目** 按钮
2. 填写项目信息：
   - **项目名称**：`whatsapp-api`（或自定义名称）
   - **项目根目录**：点击选择 `/www/wwwroot/whatsapp-api`
   - **启动文件名**：`src/server.js`
   - **端口**：`3000`
   - **Node版本**：选择 **v18.20.8** 或其他 18.x 版本
   - **启动方式**：选择 **npm**
   - **命令管理器**：选择 **npm**
3. 点击 **提交**

### 3. 等待依赖安装

宝塔会自动执行 `npm install`，这可能需要几分钟时间。您可以：

1. 点击项目右侧的 **日志** 按钮查看安装进度
2. 等待状态变为 **正常运行**（绿色）

### 4. 验证服务状态

在 Node 项目列表中，查看项目状态：

- 状态应显示为 **正常运行**（绿色圆点）
- 如果显示 **已停止** 或 **异常**，点击 **日志** 查看错误信息

### 5. 测试服务

在宝塔 **终端** 中执行：

```bash
curl http://localhost:3000/health
```

应返回：
```json
{"status":"ok","timestamp":"...","uptime":...}
```

或者直接在浏览器中访问：`http://服务器IP:3000/health`

---

## 第六步：配置 Nginx 反向代理

### 1. 创建网站

在宝塔面板 **网站** 中：

1. 点击 **添加站点**
2. 填写信息：
   - **域名**：`wsapi.your-domain.com`（替换为你的实际域名）
   - **根目录**：`/www/wwwroot/whatsapp-api/public`
   - **PHP版本**：**纯静态**
   - **数据库**：不创建
   - **FTP**：不创建
3. 点击 **提交**

### 2. 配置反向代理

1. 在网站列表中，点击刚创建网站的 **设置**
2. 选择 **反向代理** 标签
3. 点击 **添加反向代理**
4. 填写信息：
   - **代理名称**：`whatsapp-api`
   - **目标URL**：`http://127.0.0.1:3000`
   - **发送域名**：`$host`
5. 点击 **提交**

### 3. 配置静态文件访问

1. 在网站设置中，选择 **配置文件** 标签
2. 找到 `location /` 块，在其**上方**添加以下配置：

```nginx
# 静态文件（更新包下载）
location /public/ {
    alias /www/wwwroot/whatsapp-api/public/;
    expires 7d;
    add_header Cache-Control "public, immutable";
}

# 管理页面
location /admin {
    alias /www/wwwroot/whatsapp-api/public/;
    try_files $uri $uri/ /admin-dashboard.html;
}
```

3. 点击 **保存**

### 4. 调整文件上传限制

1. 在网站设置中，选择 **配置文件** 标签
2. 在 `server` 块中添加：

```nginx
client_max_body_size 100M;
```

3. 点击 **保存**

---

## 第七步：配置 SSL 证书

### 1. 申请 Let's Encrypt 证书（推荐）

1. 在网站设置中，选择 **SSL** 标签
2. 选择 **Let's Encrypt**
3. 勾选你的域名
4. 点击 **申请**
5. 等待申请完成

### 2. 开启强制 HTTPS

1. 在 SSL 页面，找到 **强制HTTPS** 开关
2. 点击开启

---

## 第八步：验证部署

### 1. 访问健康检查接口

在浏览器中访问：

```
https://wsapi.your-domain.com/health
```

应显示：
```json
{
  "status": "ok",
  "timestamp": "2025-12-10T...",
  "uptime": 123.456
}
```

### 2. 访问管理后台

在浏览器中访问：

```
https://wsapi.your-domain.com/update-admin.html
```

使用 `.env` 中配置的 `ADMIN_USERNAME` 和 `ADMIN_PASSWORD` 登录。

---

## 常见问题排查

### 问题1：502 Bad Gateway

**原因**：Node.js 服务未运行

**解决方法**：
1. 打开 **Node项目**
2. 检查 `whatsapp-api` 项目状态
3. 如果显示 **已停止**，点击 **启动** 按钮
4. 如果显示 **异常**，点击 **日志** 查看错误详情

### 问题2：数据库连接失败

**原因**：`.env` 中数据库配置错误

**解决方法**：
1. 检查 `.env` 文件中的 `DB_*` 配置
2. 确认数据库名、用户名、密码与宝塔数据库中创建的一致
3. 修改后，在 Node项目 中点击 **重启** 按钮

### 问题3：无法访问管理后台

**原因**：Nginx 配置问题

**解决方法**：
1. 检查网站根目录是否为 `/www/wwwroot/whatsapp-api/public`
2. 检查 Nginx 配置文件中是否添加了静态文件配置
3. 在网站设置中点击 **配置文件** → **保存** → 重载配置

### 问题4：文件上传失败

**原因**：文件大小限制或权限问题

**解决方法**：
1. 检查 Nginx 配置中的 `client_max_body_size` 是否设置为 `100M`
2. 在宝塔 **文件** 管理器中，给以下目录设置 `777` 权限：
   - `/www/wwwroot/whatsapp-api/logs`
   - `/www/wwwroot/whatsapp-api/storage`
   - `/www/wwwroot/whatsapp-api/public/updates`

---

## 日常维护

### 重启服务

在 **Node项目** 中，找到 `whatsapp-api` 项目，点击右侧的 **重启** 按钮。

### 查看日志

在 **Node项目** 中，点击项目右侧的 **日志** 按钮，可以查看：
- 实时运行日志
- 错误信息
- 启动信息

### 更新代码

1. 在宝塔 **文件** 管理器中，上传新的文件覆盖旧文件
2. 在 **Node项目** 中，点击项目右侧的 **映射** 按钮
3. 如果有新的依赖，点击 **安装模块** 按钮（宝塔会自动执行 npm install）
4. 点击 **重启** 按钮使更改生效

### 数据库备份

在宝塔 **数据库** 中，点击 `whatsapp_api` 右侧的 **备份** 按钮。

---

## 项目结构

```
/www/wwwroot/whatsapp-api/
├── src/
│   ├── server.js           # 服务入口（PM2 启动文件）
│   ├── app.js              # Express 应用
│   ├── config/             # 配置文件
│   ├── controllers/        # 控制器
│   ├── routes/             # 路由
│   └── database/           # 数据库脚本
├── public/
│   ├── updates/            # 扩展更新包存储
│   ├── admin-dashboard.html
│   └── update-admin.html
├── logs/                   # 日志目录
├── storage/                # 文件存储
├── .env                    # 环境变量（重要！）
└── package.json
```

---

**部署完成！**
