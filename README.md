# TikTok 风格短视频 Web App

基于 `PLAN.md` 实现的 TypeScript 全栈项目：

- 前端：`React + Vite + TypeScript + React Router + Axios + Zustand`
- 后端：`Express + TypeScript + mysql2 + JWT + multer`
- 数据库：`MySQL 8`

## 目录结构

```text
client/   React 前端
server/   Express API 与数据库脚本
PLAN.md   需求与实现基线
```

## 运行要求

- 推荐 `Node.js 20.19.0`
- `npm 11+`
- 本机可用 `MySQL 8`

当前环境如果是更高版本 Node，通常也能开发运行；正式按 `PLAN.md` 建议使用 `20.19.0`。

## 1. 安装依赖

```bash
npm install
```

## 2. 配置环境变量

复制以下文件：

- `server/.env.example` -> `server/.env`
- `client/.env.example` -> `client/.env`

## 3. 初始化数据库

先在 MySQL 中创建数据库和账号，或者直接复用有权限的账号，然后执行：

```bash
npm run db:init
npm run db:seed
```

默认会写入一个管理员账号：

- 用户名：`admin`
- 邮箱：`admin@example.com`
- 密码：`Admin123456`

## 4. 启动项目

分别开两个终端：

```bash
npm run dev:server
```

```bash
npm run dev:client
```

## 5. 默认地址

- 前端：`http://localhost:5173`
- 后端：`http://localhost:4000`
- API 健康检查：`http://localhost:4000/api/health`

## 已实现范围

- 用户注册、登录、登出、恢复登录态
- TikTok 风格竖屏视频流
- 自动播放、静音切换、点赞、收藏、评论抽屉
- 收藏页、个人中心
- 管理员登录
- 视频列表、上传、编辑、上下架、删除
- 评论管理
- MySQL schema 与 seed 脚本

## 注意

- 视频上传保存到 `server/uploads/`
- 当前版本默认要求上传浏览器可直接播放的 `MP4(H.264/AAC)`
- 如果数据库里还没有视频，前台会展示空状态

