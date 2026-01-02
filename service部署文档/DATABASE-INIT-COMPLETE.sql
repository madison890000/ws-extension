-- ============================================
-- WhatsApp API Service - 完整数据库初始化脚本
-- 整合所有表结构和初始数据
-- 创建日期: 2024-11-22
-- ============================================

-- 设置字符集
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================
-- 删除所有表（按依赖关系顺序）
-- ============================================
DROP TABLE IF EXISTS group_single_link_logs;
DROP TABLE IF EXISTS group_single_link_groups;
DROP TABLE IF EXISTS group_single_links;
DROP TABLE IF EXISTS license_activations;
DROP TABLE IF EXISTS license_keys;
DROP TABLE IF EXISTS voice_synthesis;
DROP TABLE IF EXISTS voice_transcriptions;
DROP TABLE IF EXISTS auto_reply_rules;
DROP TABLE IF EXISTS devices;
DROP TABLE IF EXISTS voices;
DROP TABLE IF EXISTS usage_logs;
DROP TABLE IF EXISTS device_sessions;
DROP TABLE IF EXISTS flows;
DROP TABLE IF EXISTS webhooks;
DROP TABLE IF EXISTS files;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS contacts;
DROP TABLE IF EXISTS `groups`;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS licenses;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS statistics;
DROP TABLE IF EXISTS message_queue;
DROP TABLE IF EXISTS api_logs;
DROP TABLE IF EXISTS proxy_servers;
DROP TABLE IF EXISTS wa_groups;
DROP TABLE IF EXISTS personal_data;
DROP TABLE IF EXISTS scheduled_statuses;
DROP TABLE IF EXISTS extension_versions;
DROP TABLE IF EXISTS whatsapp_users;

-- ============================================
-- 1. 用户表
-- ============================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20),
    api_key VARCHAR(128) UNIQUE,
    quota_stt INT DEFAULT 1000 COMMENT 'STT配额（分钟）',
    quota_tts INT DEFAULT 1000 COMMENT 'TTS配额（字符数）',
    quota_clone INT DEFAULT 10 COMMENT '克隆配额（个数）',
    quota_messages INT DEFAULT 10000 COMMENT '消息配额',
    quota_storage BIGINT DEFAULT 1073741824 COMMENT '存储配额（字节，默认1GB）',
    subscription_plan VARCHAR(50) DEFAULT 'free' COMMENT '订阅计划: free, basic, pro, enterprise',
    subscription_expires_at DATETIME,
    status VARCHAR(20) DEFAULT 'active' COMMENT 'active, suspended, deleted',
    email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP NULL,
    INDEX idx_api_key (api_key),
    INDEX idx_email (email),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 2. 卡密主表
-- ============================================
CREATE TABLE license_keys (
    id INT PRIMARY KEY AUTO_INCREMENT,
    license_key VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci UNIQUE NOT NULL COMMENT '卡密Key (格式: WPLUS-XXXX-XXXX-XXXX)',
    license_type ENUM('vip', 'pro', 'normal') DEFAULT 'normal' COMMENT '卡密类型',
    valid_days INT NOT NULL COMMENT '有效天数',
    max_activations INT DEFAULT 1 COMMENT '最大激活次数',
    activation_count INT DEFAULT 0 COMMENT '当前激活次数',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否有效',
    created_by VARCHAR(100) COMMENT '创建人',
    batch_id VARCHAR(64) COMMENT '批次ID',
    expiry_date DATETIME NULL COMMENT '过期时间（首次激活时设置）',
    metadata JSON COMMENT '额外元数据',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_license_key (license_key),
    INDEX idx_license_type (license_type),
    INDEX idx_batch_id (batch_id),
    INDEX idx_created_at (created_at),
    INDEX idx_expiry_date (expiry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='卡密主表';

-- ============================================
-- 3. 卡密激活记录表
-- ============================================
CREATE TABLE license_activations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    license_key VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '卡密Key',
    user_identifier VARCHAR(255) NOT NULL COMMENT '用户标识（如Chrome扩展ID）',
    whatsapp_phone VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NULL COMMENT 'WhatsApp手机号',
    device_info JSON COMMENT '设备信息',
    activation_ip VARCHAR(45) COMMENT '激活IP',
    user_agent TEXT COMMENT 'User Agent',
    activated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '激活时间',
    expiry_date DATETIME NOT NULL COMMENT '过期时间',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否有效',
    last_check_at TIMESTAMP NULL COMMENT '最后检查时间',
    check_count INT DEFAULT 0 COMMENT '检查次数',
    metadata JSON COMMENT '额外元数据',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_license_key (license_key),
    INDEX idx_user_identifier (user_identifier),
    INDEX idx_whatsapp_phone (whatsapp_phone),
    INDEX idx_expiry_date (expiry_date),
    INDEX idx_activated_at (activated_at),
    UNIQUE KEY uk_license_user (license_key, user_identifier),
    FOREIGN KEY (license_key) REFERENCES license_keys(license_key) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='卡密激活记录表';

-- ============================================
-- 4. 许可证表（旧版兼容）
-- ============================================
CREATE TABLE licenses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    license_key VARCHAR(64) UNIQUE NOT NULL,
    user_email VARCHAR(255),
    user_phone VARCHAR(20),
    license_type ENUM('free', 'professional', 'enterprise') DEFAULT 'free',
    valid_from DATETIME DEFAULT CURRENT_TIMESTAMP,
    valid_until DATETIME,
    max_devices INT DEFAULT 1,
    device_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 5. 设备表
-- ============================================
CREATE TABLE devices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    device_id VARCHAR(64) UNIQUE NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    cellphone VARCHAR(20) UNIQUE NOT NULL,
    device_name VARCHAR(255),
    device_status ENUM('disconnected', 'connecting', 'connected', 'error') DEFAULT 'disconnected',
    qr_code TEXT,
    qr_code_expires_at DATETIME,
    last_seen_at DATETIME,
    device_info JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_cellphone (cellphone),
    INDEX idx_status (device_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 6. 语音库表
-- ============================================
CREATE TABLE voices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    voice_id VARCHAR(64) UNIQUE NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    cellphone VARCHAR(20),
    voice_name VARCHAR(255) NOT NULL,
    voice_provider ENUM('openai', 'elevenlabs', 'custom') DEFAULT 'elevenlabs',
    provider_voice_id VARCHAR(255),
    sample_files JSON,
    voice_settings JSON,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_cellphone (cellphone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 7. 自动回复规则表
-- ============================================
CREATE TABLE auto_reply_rules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    rule_id VARCHAR(64) UNIQUE NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    cellphone VARCHAR(20),
    rule_name VARCHAR(255) NOT NULL,
    trigger_type ENUM('keyword', 'regex', 'all') DEFAULT 'keyword',
    trigger_value TEXT,
    reply_type ENUM('text', 'template', 'flow') DEFAULT 'text',
    reply_content TEXT,
    conditions JSON,
    priority INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    usage_count INT DEFAULT 0,
    last_triggered_at DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_cellphone (cellphone),
    INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 8. 语音转录记录表
-- ============================================
CREATE TABLE voice_transcriptions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    transcription_id VARCHAR(64) UNIQUE NOT NULL,
    user_id VARCHAR(64),
    audio_hash VARCHAR(64),
    audio_url TEXT,
    transcription_text TEXT,
    language VARCHAR(10),
    duration_seconds DECIMAL(10,2),
    provider VARCHAR(50),
    cost DECIMAL(10,4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 9. 语音合成记录表
-- ============================================
CREATE TABLE voice_synthesis (
    id INT PRIMARY KEY AUTO_INCREMENT,
    synthesis_id VARCHAR(64) UNIQUE NOT NULL,
    user_id VARCHAR(64),
    text_content TEXT,
    voice_id VARCHAR(64),
    audio_url TEXT,
    duration_seconds DECIMAL(10,2),
    provider VARCHAR(50),
    cost DECIMAL(10,4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 10. 群组单链接主表
-- ============================================
CREATE TABLE group_single_links (
    id INT PRIMARY KEY AUTO_INCREMENT,
    link_id VARCHAR(64) UNIQUE NOT NULL COMMENT '单链接唯一标识（用于拼接URL）',
    user_id VARCHAR(64) NOT NULL COMMENT '创建者用户ID',
    cellphone VARCHAR(20) NOT NULL COMMENT '创建者手机号',
    title VARCHAR(255) NOT NULL COMMENT '单链接标题',
    description TEXT COMMENT '单链接描述',
    distribution_strategy ENUM('round_robin', 'least_members', 'random') DEFAULT 'least_members' COMMENT '成员分配策略',
    max_members_per_group INT DEFAULT 256 COMMENT '每个群组最大成员数',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
    total_clicks INT DEFAULT 0 COMMENT '总点击次数',
    total_joins INT DEFAULT 0 COMMENT '总加入人数',
    metadata JSON COMMENT '额外元数据',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_cellphone (cellphone),
    INDEX idx_link_id (link_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='群组单链接主表';

-- ============================================
-- 11. 群组单链接关联群组表
-- ============================================
CREATE TABLE group_single_link_groups (
    id INT PRIMARY KEY AUTO_INCREMENT,
    single_link_id INT NOT NULL COMMENT '关联的单链接主键ID',
    group_id VARCHAR(100) NOT NULL COMMENT 'WhatsApp群组ID',
    group_name VARCHAR(255) NOT NULL COMMENT '群组名称',
    invite_link VARCHAR(500) COMMENT '群组邀请链接',
    current_members INT DEFAULT 0 COMMENT '当前成员数',
    max_members INT DEFAULT 256 COMMENT '最大成员数',
    is_full BOOLEAN DEFAULT FALSE COMMENT '是否已满',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
    priority INT DEFAULT 0 COMMENT '优先级（数字越大优先级越高）',
    total_assigned INT DEFAULT 0 COMMENT '通过单链接分配的总人数',
    last_assigned_at DATETIME COMMENT '最后分配时间',
    metadata JSON COMMENT '额外元数据',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (single_link_id) REFERENCES group_single_links(id) ON DELETE CASCADE,
    INDEX idx_single_link_id (single_link_id),
    INDEX idx_group_id (group_id),
    INDEX idx_is_active (is_active),
    INDEX idx_is_full (is_full)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='群组单链接关联群组表';

-- ============================================
-- 12. 群组单链接访问日志表
-- ============================================
CREATE TABLE group_single_link_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    link_id VARCHAR(64) NOT NULL COMMENT '单链接ID',
    group_id VARCHAR(100) COMMENT '分配到的群组ID',
    visitor_ip VARCHAR(45) COMMENT '访问者IP',
    user_agent TEXT COMMENT '访问者User Agent',
    action ENUM('click', 'join', 'full', 'error') NOT NULL COMMENT '操作类型',
    error_message TEXT COMMENT '错误信息',
    metadata JSON COMMENT '额外元数据',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_link_id (link_id),
    INDEX idx_group_id (group_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='群组单链接访问日志表';

-- ============================================
-- 13. Webhook表
-- ============================================
CREATE TABLE webhooks (
    id INT PRIMARY KEY AUTO_INCREMENT,
    webhook_id VARCHAR(64) UNIQUE NOT NULL,
    cellphone VARCHAR(20) NOT NULL,
    webhook_url VARCHAR(500) NOT NULL,
    webhook_type ENUM('standard', 'smart', 'smart_wh') DEFAULT 'standard',
    events JSON,
    config JSON,
    is_active BOOLEAN DEFAULT TRUE,
    last_triggered_at DATETIME,
    trigger_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 14. 文件表
-- ============================================
CREATE TABLE files (
    id INT PRIMARY KEY AUTO_INCREMENT,
    file_hash VARCHAR(64) UNIQUE NOT NULL,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255),
    file_type VARCHAR(50),
    mime_type VARCHAR(100),
    file_size BIGINT,
    file_path VARCHAR(500),
    file_url VARCHAR(500),
    thumbnail_url VARCHAR(500),
    uploaded_by VARCHAR(20),
    upload_ip VARCHAR(45),
    download_count INT DEFAULT 0,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 15. 群组表
-- ============================================
CREATE TABLE wa_groups (
    id INT PRIMARY KEY AUTO_INCREMENT,
    group_id VARCHAR(64) UNIQUE NOT NULL,
    group_name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50),
    invite_link VARCHAR(500),
    qr_code_url VARCHAR(500),
    member_count INT DEFAULT 0,
    admin_count INT DEFAULT 0,
    is_public BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    tags JSON,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 16. 个性化数据表
-- ============================================
CREATE TABLE personal_data (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id VARCHAR(64) UNIQUE NOT NULL,
    cellphone VARCHAR(20),
    settings JSON,
    preferences JSON,
    custom_data JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 17. Flow流程表
-- ============================================
CREATE TABLE flows (
    id INT PRIMARY KEY AUTO_INCREMENT,
    flow_id VARCHAR(64) UNIQUE NOT NULL,
    cellphone VARCHAR(20) NOT NULL,
    flow_name VARCHAR(255),
    flow_data JSON,
    messages JSON,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 18. 代理服务器表
-- ============================================
CREATE TABLE proxy_servers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    proxy_ip VARCHAR(45) UNIQUE NOT NULL,
    country_code CHAR(2) NOT NULL,
    country_name VARCHAR(100),
    city VARCHAR(100),
    server_type ENUM('datacenter', 'residential') DEFAULT 'datacenter',
    speed_score INT DEFAULT 0,
    reliability_score INT DEFAULT 0,
    is_online BOOLEAN DEFAULT TRUE,
    last_check_at DATETIME,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 19. API日志表
-- ============================================
CREATE TABLE api_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    user_id VARCHAR(64),
    request_data JSON,
    response_status INT,
    response_time INT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 20. 消息队列表
-- ============================================
CREATE TABLE message_queue (
    id INT PRIMARY KEY AUTO_INCREMENT,
    message_id VARCHAR(64) UNIQUE NOT NULL,
    cellphone VARCHAR(20) NOT NULL,
    message_type ENUM('text', 'image', 'video', 'document', 'audio', 'button'),
    message_content JSON NOT NULL,
    status ENUM('pending', 'processing', 'sent', 'failed') DEFAULT 'pending',
    scheduled_at DATETIME,
    sent_at DATETIME,
    error_message TEXT,
    retry_count INT DEFAULT 0,
    max_retries INT DEFAULT 3,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 21. 统计数据表
-- ============================================
CREATE TABLE statistics (
    id INT PRIMARY KEY AUTO_INCREMENT,
    stat_date DATE NOT NULL,
    stat_type VARCHAR(50) NOT NULL,
    user_id VARCHAR(64),
    metric_name VARCHAR(100) NOT NULL,
    metric_value DECIMAL(15,2) DEFAULT 0,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_stat (stat_date, stat_type, user_id, metric_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 22. 定时状态任务表 (ScheduledStatus.js)
-- ============================================
CREATE TABLE scheduled_statuses (
    `id` INT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
    `task_id` VARCHAR(64) UNIQUE NOT NULL COMMENT '任务唯一标识',
    
    -- 用户信息
    `user_id` INT NOT NULL COMMENT '用户ID',
    `device_id` VARCHAR(100) NOT NULL COMMENT '设备ID',
    `phone` VARCHAR(20) NOT NULL COMMENT '手机号',
    
    -- 任务信息
    `scheduled_time` BIGINT NOT NULL COMMENT '计划执行时间（毫秒时间戳）',
    `created_time` BIGINT NOT NULL COMMENT '创建时间（毫秒时间戳）',
    `type` ENUM('text', 'media') NOT NULL DEFAULT 'text' COMMENT '状态类型',
    `status` ENUM('pending', 'processing', 'completed', 'failed', 'cancelled') NOT NULL DEFAULT 'pending' COMMENT '任务状态',
    
    -- 内容信息
    `text` TEXT COMMENT '文本内容',
    `color` VARCHAR(20) DEFAULT '#3051d3' COMMENT '背景颜色',
    `font` INT DEFAULT 0 COMMENT '字体索引(0-9)',
    `mentions` JSON COMMENT '提及的群组ID列表',
    
    -- 媒体信息
    `media_url` VARCHAR(500) COMMENT '媒体文件URL',
    `media_type` VARCHAR(50) COMMENT '媒体类型',
    
    -- 重复配置
    `repeat_enabled` BOOLEAN DEFAULT FALSE COMMENT '是否启用重复',
    `repeat_config` JSON COMMENT '重复配置',
    
    -- 执行信息
    `last_execution_time` BIGINT COMMENT '最后执行时间',
    `execution_count` INT DEFAULT 0 COMMENT '已执行次数',
    `max_executions` INT COMMENT '最大执行次数',
    `error_message` TEXT COMMENT '错误信息',
    
    -- 时间戳
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '记录创建时间',
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '记录更新时间',
    
    -- 索引
    INDEX `idx_user_id` (`user_id`),
    INDEX `idx_device_id` (`device_id`),
    INDEX `idx_phone` (`phone`),
    INDEX `idx_scheduled_time` (`scheduled_time`),
    INDEX `idx_status` (`status`),
    INDEX `idx_type` (`type`),
    INDEX `idx_user_status` (`user_id`, `status`),
    INDEX `idx_device_status` (`device_id`, `status`),
    INDEX `idx_phone_status` (`phone`, `status`),
    INDEX `idx_scheduled_status` (`scheduled_time`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='定时状态任务表';

-- ============================================
-- 23. 扩展版本管理表 (ExtensionVersion.js)
-- ============================================
CREATE TABLE extension_versions (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `version` VARCHAR(20) NOT NULL COMMENT '语义化版本号 (如 2.1.0)',
    `update_type` ENUM('hot', 'full') NOT NULL DEFAULT 'full' COMMENT '更新类型: hot=热更新, full=完整更新',
    `changelog` TEXT COMMENT '更新日志',
    `file_name` VARCHAR(255) COMMENT '文件名',
    `file_path` VARCHAR(500) COMMENT '文件存储路径',
    `file_size` BIGINT DEFAULT 0 COMMENT '文件大小(字节)',
    `checksum` VARCHAR(64) COMMENT 'MD5校验和',
    `min_chrome_version` VARCHAR(20) COMMENT '最低Chrome版本要求',
    `is_active` BOOLEAN DEFAULT FALSE COMMENT '是否为当前活跃版本',
    `release_date` DATETIME COMMENT '发布日期',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_version` (`version`),
    INDEX `idx_is_active` (`is_active`),
    INDEX `idx_release_date` (`release_date`),
    INDEX `idx_update_type` (`update_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='扩展版本管理表';

-- ============================================
-- 24. WhatsApp 用户表 (WhatsAppUser.js)
-- ============================================
CREATE TABLE whatsapp_users (
    `id` INT PRIMARY KEY AUTO_INCREMENT,
    `phone` VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci UNIQUE NOT NULL COMMENT '手机号（唯一标识）',
    `name` VARCHAR(255) NULL COMMENT '用户名称',
    `avatar_url` TEXT NULL COMMENT '头像URL',
    `total_activations` INT DEFAULT 0 COMMENT '总激活次数',
    `active_licenses` INT DEFAULT 0 COMMENT '当前有效许可证数',
    `is_blocked` BOOLEAN DEFAULT FALSE COMMENT '是否被封禁',
    `metadata` JSON COMMENT '额外元数据',
    `first_seen_at` DATETIME NULL COMMENT '首次出现时间',
    `last_active_at` DATETIME NULL COMMENT '最后活跃时间',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_phone` (`phone`),
    INDEX `idx_is_blocked` (`is_blocked`),
    INDEX `idx_last_active` (`last_active_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci COMMENT='WhatsApp用户表';

-- ============================================
-- 插入初始数据
-- ============================================

-- 插入默认管理员账号
INSERT INTO users (username, email, password_hash, phone_number, api_key, subscription_plan, status, email_verified) VALUES
('admin', 'admin@whatsapp-api.local', '$2a$10$hBSteJIk0GIbjjUg2boDK.KM4f.8VwJfBZXLmn6IKq5auw5zAj8wK', NULL, 'wup_d2e01901af0712dfe591b26c3e79352e0ae2eef8886208a2cb60340ab8bcf77b', 'enterprise', 'active', TRUE);

-- 插入测试卡密
INSERT INTO license_keys (license_key, license_type, valid_days, max_activations, created_by, batch_id) VALUES
-- VIP卡密 (365天)
('WPLUS-TEST-VVVV-ABCV', 'vip', 365, 1, 'system', 'TEST-BATCH-001'),
('WPLUS-2024-V123-VIPV', 'vip', 365, 3, 'system', 'TEST-BATCH-001'),
('WPLUS-GOLD-VVVV-VIP1', 'vip', 365, 5, 'system', 'TEST-BATCH-001'),
-- Pro卡密 (90天)
('WPLUS-DEMO-PPPP-CDEP', 'pro', 90, 1, 'system', 'TEST-BATCH-002'),
('WPLUS-2024-P123-PROP', 'pro', 90, 2, 'system', 'TEST-BATCH-002'),
('WPLUS-PREM-PPPP-PRO1', 'pro', 90, 3, 'system', 'TEST-BATCH-002'),
-- 普通卡密 (30天)
('WPLUS-2024-TEST-1234', 'normal', 30, 1, 'system', 'TEST-BATCH-003'),
('WPLUS-DEMO-FREE-ABC1', 'normal', 30, 1, 'system', 'TEST-BATCH-003'),
('WPLUS-TRIAL-2024-XYZ', 'normal', 30, 1, 'system', 'TEST-BATCH-003');

-- 插入默认许可证
INSERT INTO licenses (license_key, user_email, license_type, valid_until, max_devices)
VALUES 
('DEV-FREE-LICENSE-KEY-001', 'dev@example.com', 'free', DATE_ADD(NOW(), INTERVAL 1 YEAR), 1),
('DEV-PRO-LICENSE-KEY-002', 'pro@example.com', 'professional', DATE_ADD(NOW(), INTERVAL 1 YEAR), 5),
('DEV-ENT-LICENSE-KEY-003', 'ent@example.com', 'enterprise', DATE_ADD(NOW(), INTERVAL 1 YEAR), 100);

-- 插入默认代理服务器
INSERT INTO proxy_servers (proxy_ip, country_code, country_name, city, speed_score, reliability_score)
VALUES 
('192.0.2.1', 'US', 'United States', 'New York', 85, 90),
('192.0.2.2', 'UK', 'United Kingdom', 'London', 80, 88),
('192.0.2.3', 'DE', 'Germany', 'Frankfurt', 90, 92),
('192.0.2.4', 'SG', 'Singapore', 'Singapore', 88, 89),
('192.0.2.5', 'BR', 'Brazil', 'São Paulo', 75, 85);

-- 插入测试群组单链接
INSERT INTO group_single_links (
    link_id, 
    user_id, 
    cellphone, 
    title, 
    description, 
    distribution_strategy,
    max_members_per_group
) VALUES (
    'test-link-001',
    'user123',
    '1234567890',
    '技术交流群组集合',
    '欢迎加入我们的技术交流社区！我们会自动将您分配到合适的群组',
    'least_members',
    256
);

-- 获取刚插入的主键ID并插入关联群组
SET @single_link_id = LAST_INSERT_ID();
INSERT INTO group_single_link_groups (
    single_link_id,
    group_id,
    group_name,
    invite_link,
    current_members,
    max_members,
    is_full,
    priority
) VALUES 
(
    @single_link_id,
    'group-tech-001',
    '技术交流群 1',
    'https://chat.whatsapp.com/invite1',
    150,
    256,
    FALSE,
    1
),
(
    @single_link_id,
    'group-tech-002',
    '技术交流群 2',
    'https://chat.whatsapp.com/invite2',
    80,
    256,
    FALSE,
    2
);

-- 恢复外键检查
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================
-- 验证表创建
-- ============================================
SELECT '✅ 数据库初始化完成！' as status;

SELECT 'license_keys' as table_name, COUNT(*) as record_count FROM license_keys
UNION ALL SELECT 'license_activations', COUNT(*) FROM license_activations
UNION ALL SELECT 'licenses', COUNT(*) FROM licenses
UNION ALL SELECT 'proxy_servers', COUNT(*) FROM proxy_servers
UNION ALL SELECT 'group_single_links', COUNT(*) FROM group_single_links
UNION ALL SELECT 'group_single_link_groups', COUNT(*) FROM group_single_link_groups
UNION ALL SELECT 'devices', COUNT(*) FROM devices
UNION ALL SELECT 'voices', COUNT(*) FROM voices
UNION ALL SELECT 'auto_reply_rules', COUNT(*) FROM auto_reply_rules
UNION ALL SELECT 'voice_transcriptions', COUNT(*) FROM voice_transcriptions
UNION ALL SELECT 'voice_synthesis', COUNT(*) FROM voice_synthesis
UNION ALL SELECT 'webhooks', COUNT(*) FROM webhooks
UNION ALL SELECT 'files', COUNT(*) FROM files
UNION ALL SELECT 'wa_groups', COUNT(*) FROM wa_groups
UNION ALL SELECT 'personal_data', COUNT(*) FROM personal_data
UNION ALL SELECT 'flows', COUNT(*) FROM flows
UNION ALL SELECT 'api_logs', COUNT(*) FROM api_logs
UNION ALL SELECT 'message_queue', COUNT(*) FROM message_queue
UNION ALL SELECT 'statistics', COUNT(*) FROM statistics
UNION ALL SELECT 'scheduled_statuses', COUNT(*) FROM scheduled_statuses
UNION ALL SELECT 'extension_versions', COUNT(*) FROM extension_versions
UNION ALL SELECT 'whatsapp_users', COUNT(*) FROM whatsapp_users;

SELECT '
========================================
✅ WhatsApp API Service 数据库初始化完成！
========================================
📊 已创建 24 个表:
  1. users - 用户表 (1个默认管理员)
  2. license_keys - 卡密主表 (9条测试数据)
  3. license_activations - 卡密激活记录表
  4. licenses - 许可证表 (3条测试数据)
  5. devices - 设备表
  6. voices - 语音库表
  7. auto_reply_rules - 自动回复规则表
  8. voice_transcriptions - 语音转录记录表
  9. voice_synthesis - 语音合成记录表
  10. group_single_links - 群组单链接主表 (1条测试数据)
  11. group_single_link_groups - 群组单链接关联表 (2条测试数据)
  12. group_single_link_logs - 群组单链接日志表
  13. webhooks - Webhook表
  14. files - 文件表
  15. wa_groups - 群组表
  16. personal_data - 个性化数据表
  17. flows - Flow流程表
  18. proxy_servers - 代理服务器表 (5条测试数据)
  19. api_logs - API日志表
  20. message_queue - 消息队列表
  21. statistics - 统计数据表
  22. scheduled_statuses - 定时状态任务表
  23. extension_versions - 扩展版本管理表
  24. whatsapp_users - WhatsApp用户表

👤 默认管理员账号:
  邮箱: admin@whatsapp-api.local
  密码: admin123
  API Key: wup_d2e01901af0712dfe591b26c3e79352e0ae2eef8886208a2cb60340ab8bcf77b
  订阅计划: enterprise
  ⚠️  请在生产环境中立即修改密码！

🔑 测试卡密:
  VIP: WPLUS-TEST-VVVV-ABCV (365天)
  Pro: WPLUS-DEMO-PPPP-CDEP (90天)
  普通: WPLUS-2024-TEST-1234 (30天)

🌐 群组单链接测试:
  URL: http://localhost:3000/join/test-link-001

✅ 可以开始使用了！
========================================
' as info;
