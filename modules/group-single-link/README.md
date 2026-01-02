# 群组单链接功能模块 (Group Single Link)

## 功能概述

群组单链接功能允许用户创建一个统一的入口链接，自动将访问者分配到多个WhatsApp群组中未满的群组，实现智能负载均衡。

## 核心功能

### 1. 单链接管理
- 创建群组单链接
- 编辑单链接配置
- 删除单链接
- 启用/禁用单链接

### 2. 群组管理
- 添加群组到单链接
- 从单链接中移除群组
- 更新群组信息（成员数、状态等）
- 设置群组优先级

### 3. 分配策略
- **最少成员优先** (`least_members`): 优先分配到成员最少的群组
- **轮询** (`round_robin`): 按照上次分配时间轮流分配
- **随机** (`random`): 随机选择一个可用群组

### 4. 统计与分析
- 链接点击次数
- 成功加入人数
- 各群组分配情况
- 访问日志查看

## 使用场景

1. **活动推广**: 创建5个群，只分享1个链接，自动分配到可用的群组
2. **客服群组**: 自动分配客户到可用的客服群组
3. **社群管理**: 同主题多个群组，统一管理

## 工作流程

1. 创建多个WhatsApp群组
2. 在系统中创建单链接并添加所有群组
3. 系统生成统一链接
4. 分享统一链接给用户
5. 用户点击后自动分配到未满的群组

## 文件结构

```
group-single-link/
├── index.js              # 模块主入口
├── core.js               # 核心业务逻辑
├── ui.js                 # 用户界面组件
├── locales.js            # 多语言文本
├── storage.js            # 数据存储处理
├── api.js                # API调用封装
├── styles.css            # 模块样式
└── README.md             # 说明文档
```

## API端点

详见后端 API 文档: `GROUP-SINGLE-LINK-API-DOC.md`

## 技术栈

- **前端**: Vanilla JavaScript + Bootstrap 5
- **UI组件**: SweetAlert2, Toastr, Alertify
- **后端API**: RESTful API (Node.js + Express)
- **数据库**: MySQL

## 使用示例

```javascript
// 创建单链接
const linkData = {
  title: '技术交流群组',
  description: '欢迎加入',
  distribution_strategy: 'least_members',
  groups: [/* 群组列表 */]
};

await GroupSingleLink.createLink(linkData);

// 获取用户的所有单链接
const links = await GroupSingleLink.getUserLinks(userId);

// 添加群组到现有单链接
await GroupSingleLink.addGroup(linkId, groupData);
```

## 权限要求

- 需要用户登录
- 需要连接到后端API服务
- 需要WhatsApp Web已登录

## 版本信息

- **版本**: 1.0.0
- **创建日期**: 2025-01-09
- **作者**: WhatsUp+ Team

## License

MIT License

