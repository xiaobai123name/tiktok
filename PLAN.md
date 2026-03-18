# 简化版 TikTok Web App 方案

## Summary

基于现有笔记本环境，采用 `React + Vite`、`Node.js + Express`、`MySQL` 实现一个原生 App 风格的短视频 Web 应用，目标是在尽量复用现有依赖环境的前提下完成完整闭环：

- 前台：浏览、连续刷视频、播放控制、点赞、评论、收藏、登录注册、个人收藏列表
- 后台：视频上传、编辑、上下架、评论管理、基础内容管理
- 终端：移动端优先的竖屏体验，桌面端仅保证可访问和基础适配
- 内容分发：不做个性化推荐算法，首页默认按“发布时间倒序 + 可选人工置顶”排序
- 账号体系：完整账号系统，采用 `用户名/邮箱 + 密码` 登录注册
- 鉴权策略：`JWT` 有效期固定 `7 天`，不引入 `refresh token`
- Feed 分页：采用基于 `(published_at, id)` 的游标分页，避免无限滚动中的重复和漏数问题
- 环境复用策略：固定复用本机已有 `Node 20.19.0`、`npm 11.6.2`、`MySQL 8.0.36`，不引入 Docker、ORM、Yarn、Redis 等额外基础设施
- 数据访问层：固定使用 `mysql2 + 原生 SQL`
- 角色：`user`、`admin` 两类；仅 `admin` 可进入管理端上传和维护视频

## PRD

### 1. 产品目标

构建一个可实际演示和可继续扩展的短视频产品雏形，让用户能够像使用 TikTok 一样刷视频并完成基础互动，同时让管理员能够管理内容供给，形成完整业务闭环。

### 2. 目标用户

- 普通用户：消费短视频内容，进行点赞、评论、收藏
- 管理员：上传视频、编辑视频信息、上下架视频、管理评论

### 3. 核心用户价值

- 用户可以低门槛、顺滑地浏览短视频
- 用户的互动行为可持久化并回看
- 管理员能独立维护内容，不依赖开发手工改库

### 4. 核心使用流程

普通用户流程：
1. 进入首页视频流
2. 自动播放当前视频
3. 上下滑动切换视频
4. 点赞、打开评论面板发表评论、收藏视频
5. 登录后可保留互动状态
6. 在“我的收藏”中查看已收藏内容

管理员流程：
1. 进入后台登录
2. 上传视频文件和封面
3. 填写标题、描述、发布状态
4. 管理视频上下架和排序
5. 查看并删除违规评论

### 5. 功能范围

In Scope：
- 用户注册、登录、退出
- 首页视频流
- 单视频自动播放与切换
- 点赞
- 评论列表、发表评论、删除自己的评论
- 收藏与取消收藏
- 我的收藏页
- 管理员后台登录
- 视频上传、编辑、上下架、删除
- 评论管理
- 基础搜索仅限后台按标题筛选视频

Out of Scope：
- 关注/粉丝系统
- 私信
- 分享到第三方平台
- 直播
- 个性化推荐算法
- 举报审核流程
- 多级权限系统
- 音乐版权库、特效、滤镜
- 视频转码集群和复杂媒体处理流水线
- 原生 App 客户端
- Refresh token 与静默续期机制
- Docker 化部署
- ORM / schema codegen 工具链
- Redis / 消息队列 / 对象存储等附加基础设施

### 6. 成功标准

产品层面：
- 用户可连续刷视频，交互链路完整无阻塞
- 点赞、评论、收藏状态可实时回显并持久化
- 管理员可独立完成视频内容发布和下架

体验层面：
- 手机竖屏下首屏可用
- 视频切换流畅，无明显布局抖动
- 评论弹层和播放器交互不冲突

工程层面：
- 前后端职责清晰
- API 和数据模型支持后续扩展
- Feed 在无限滚动下不因分页策略产生重复或漏数
- 在现有本机环境上即可完成开发和运行，不依赖新增系统级组件

## UI / UX 设计

### 1. 设计原则

- 强化移动端原生 App 感
- 竖屏沉浸式浏览优先
- 降低界面噪音，主视觉始终是视频
- 互动路径短，常用操作单手可达
- 保证基础加载反馈和失败反馈

### 2. 信息架构

前台：
- 启动页/登录页
- 首页视频流
- 评论面板
- 我的收藏页
- 个人中心页

后台：
- 登录页
- 视频列表页
- 上传/编辑视频页
- 评论管理页

### 3. 前台关键页面

#### 首页视频流

布局：
- 全屏竖屏视频容器
- 顶部：品牌名、入口标签，可保留“推荐”单 Tab 占位
- 右侧悬浮操作栏：头像占位、点赞、评论、收藏
- 底部：视频标题、描述、标签、作者信息
- 底部导航：首页、收藏、我的

交互：
- 上下滑切换视频
- 当前卡片自动播放，切走即暂停
- 点击视频区域播放/暂停
- 长按可静音/取消静音，或在右上角提供静音按钮
- 预加载下一条视频元数据与媒体资源
- 滚动触底时基于最后一条视频的 `(published_at, id)` 请求下一批数据

状态：
- 加载中：视频骨架屏 + 占位封面
- 空状态：暂无可播放视频
- 错误态：视频加载失败，可切换下一条
- 到底状态：明确展示“没有更多内容”

#### 评论面板

布局：
- 底部抽屉弹层，占屏约 70%
- 顶部显示评论数
- 中间为评论列表
- 底部固定输入框与发送按钮

交互：
- 上滑展开，下滑关闭
- 未登录点击输入框时跳转登录
- 已登录可发表评论
- 用户可删除自己的评论
- 管理员可在后台删除任意评论

状态：
- 空状态：暂无评论，成为第一个评论者
- 发送中：按钮 loading
- 失败态：toast 提示并保留输入内容

#### 我的收藏页

布局：
- 双列封面流
- 卡片信息：封面、标题、时长、收藏时间
- 点击进入对应视频并定位播放

状态：
- 空状态：还没有收藏任何视频

#### 个人中心页

内容：
- 用户头像、昵称、邮箱
- 登录状态展示
- 收藏数量、评论数量
- 退出登录

### 4. 后台关键页面

#### 视频列表页
- 表格字段：封面、标题、作者、时长、状态、发布时间、互动统计
- 支持标题搜索、状态筛选、上下架切换、编辑、删除

#### 上传/编辑视频页
- 表单字段：标题、描述、标签、封面、视频文件、发布状态、排序权重
- 上传后显示预览
- 支持编辑已有视频元数据

#### 评论管理页
- 查看评论内容、所属视频、评论用户、时间
- 支持删除评论

### 5. 视觉方向

- 整体采用深色沉浸式界面
- 视频页背景以纯黑或近黑为主，提升内容聚焦
- 操作图标高对比、圆形按钮、轻量发光反馈
- 动效以滑动切换、弹层上浮、按钮状态切换为主
- 桌面端居中展示手机模拟容器，两侧留白

## 技术文档

### 1. 现有环境基线

已确认可复用环境：
- `Node.js v20.19.0` 作为项目标准运行时
- `npm 11.6.2` 作为唯一标准包管理器
- `MySQL 8.0.36`，本机 `MySQL80` 服务已运行
- `git 2.53.0`

明确不作为项目标准依赖：
- 不使用当前 PATH 默认的 `Node 24.13.0` 作为项目基线
- 不要求安装 `yarn`
- 不要求切换到 `pnpm`
- 不引入 Docker
- 不引入 Redis
- 不引入 ORM 和代码生成工具

原因：
- `Node 20.19.0` 为现成本机 LTS，和 `Vite`、`React`、常见后端库兼容性更稳
- `npm` 已可用，能减少团队额外工作流差异
- 现有 `MySQL80` 已在运行，直接复用成本最低

### 2. 总体架构

采用单体前后端分离架构：

- 前端：`React + Vite + React Router + Axios + Zustand`
- 后端：`Node.js + Express`
- 数据库：`MySQL 8`
- 数据访问层：`mysql2 + 原生 SQL`
- 文件存储：本地磁盘存储 `uploads/`，由 Express 静态托管
- 鉴权：`JWT access token`
- 密码：`bcrypt` 哈希
- 部署形态：前端静态资源 + Express API 服务 + 本机 MySQL

系统边界：
- 前端负责页面渲染、播放控制、用户交互、状态管理
- 后端负责认证、业务逻辑、媒体元数据管理、评论与互动写入
- MySQL 负责持久化
- 本地存储负责原始视频文件和封面文件

### 3. 最小依赖策略

前端依赖只引入：
- `react`
- `react-dom`
- `react-router-dom`
- `axios`
- `zustand`

后端依赖只引入：
- `express`
- `mysql2`
- `jsonwebtoken`
- `bcrypt`
- `multer`
- `cors`
- `dotenv`

开发依赖保持最小：
- 前端：`vite`、`@vitejs/plugin-react`
- 后端：可选 `nodemon`

不引入：
- `Prisma`
- `Sequelize`
- `TypeORM`
- `Redis`
- `BullMQ`
- `socket.io`
- `Docker Compose`

### 4. 模块划分

前端模块：
- `auth`：登录、注册、用户态
- `feed`：视频流、滑动切换、预加载
- `player`：播放控制、静音、进度处理
- `interaction`：点赞、评论、收藏
- `profile`：个人中心、收藏页
- `admin`：视频管理、评论管理

后端模块：
- `auth`：注册、登录、鉴权中间件
- `users`：个人信息、用户查询
- `videos`：视频列表、详情、上传、编辑、上下架
- `likes`：点赞/取消点赞
- `favorites`：收藏/取消收藏、收藏列表
- `comments`：评论查询、新增、删除
- `admin`：后台权限校验、管理接口

后端代码组织建议：
- `routes/`：路由层
- `controllers/`：HTTP 层入参与响应
- `services/`：业务逻辑
- `repositories/`：SQL 查询与数据写入
- `middlewares/`：鉴权、错误处理、上传校验
- `config/`：数据库、JWT、上传目录等配置

### 5. 数据模型

#### users
- `id`
- `username`，唯一
- `email`，唯一
- `password_hash`
- `avatar_url`，可空
- `role`，`user|admin`
- `created_at`
- `updated_at`

#### videos
- `id`
- `title`
- `description`
- `video_url`
- `cover_url`
- `duration`
- `status`，`draft|published|archived`
- `sort_weight`
- `created_by`
- `published_at`
- `created_at`
- `updated_at`

#### video_tags
- `id`
- `video_id`
- `tag_name`

#### likes
- `id`
- `user_id`
- `video_id`
- `created_at`
- 唯一索引：`(user_id, video_id)`

#### favorites
- `id`
- `user_id`
- `video_id`
- `created_at`
- 唯一索引：`(user_id, video_id)`

#### comments
- `id`
- `user_id`
- `video_id`
- `content`
- `status`，`visible|deleted`
- `created_at`
- `updated_at`

必要索引：
- `videos(status, sort_weight, published_at, id)`
- `likes(video_id)`
- `favorites(video_id)`
- `comments(video_id, status, created_at)`

派生统计字段：
- 视频点赞数、评论数、收藏数不单独存冗余字段，列表查询阶段通过聚合返回；如后续性能不足，再增加统计表或缓存

### 6. 数据库复用策略

固定方案：
- 直接复用本机已运行的 `MySQL80`
- 项目仅新增业务数据库和业务账号
- demo 阶段允许先使用现有管理员账号执行初始化，再补业务账号授权
- 不单独再装数据库实例，不用 Docker MySQL

初始化原则：
- 新建独立业务库，例如 `tikflow_demo`
- 新建独立业务账号，例如 `tiktok_app`
- 最小权限授权给业务库
- 管理员初始账号通过 SQL seed 脚本写入

### 7. API 设计

#### Auth
- `POST /api/auth/register`
  - 入参：`username, email, password`
  - 出参：`user, token`
  - token 有效期：`7d`
- `POST /api/auth/login`
  - 入参：`emailOrUsername, password`
  - 出参：`user, token`
  - token 有效期：`7d`
- `GET /api/auth/me`
  - 需登录
  - 出参：当前用户信息
- `POST /api/auth/logout`
  - 前端本地删除 token，服务端可返回成功占位，不维护 refresh/session 状态

#### Feed / Videos
- `GET /api/videos`
  - 查询参数：`cursorPublishedAt, cursorId, limit`
  - 仅返回 `published` 视频
  - 排序：`sort_weight DESC, published_at DESC, id DESC`
  - 分页规则：
    - 首次请求不传游标
    - 后续请求携带上一页最后一条记录的 `published_at` 与 `id`
  - 返回字段包含：
    - 基础视频信息
    - `likeCount, commentCount, favoriteCount`
    - 当前用户态下的 `liked, favorited`
    - `nextCursor: { publishedAt, id } | null`
    - `hasMore: boolean`
- `GET /api/videos/:id`
  - 返回视频详情
- `POST /api/admin/videos`
  - 管理员上传视频与封面，使用 `multipart/form-data`
- `PUT /api/admin/videos/:id`
  - 管理员编辑元数据
- `PATCH /api/admin/videos/:id/status`
  - 管理员切换状态
- `DELETE /api/admin/videos/:id`
  - 管理员删除视频

#### Likes
- `POST /api/videos/:id/like`
  - 登录必需
  - 行为：如果未点赞则创建点赞；如果已点赞则取消点赞
  - 出参：`liked, likeCount`

#### Favorites
- `POST /api/videos/:id/favorite`
  - 登录必需
  - 行为：切换收藏状态
  - 出参：`favorited, favoriteCount`
- `GET /api/me/favorites`
  - 登录必需
  - 返回当前用户收藏列表

#### Comments
- `GET /api/videos/:id/comments`
  - 返回可见评论，按创建时间倒序
- `POST /api/videos/:id/comments`
  - 登录必需
  - 入参：`content`
  - 限制长度，例如 1 到 500 字
- `DELETE /api/comments/:id`
  - 登录必需
  - 仅评论作者或管理员可删

#### Admin Comments
- `GET /api/admin/comments`
  - 管理员查看评论列表
- `DELETE /api/admin/comments/:id`
  - 管理员删除评论

### 8. 前端路由设计

前台：
- `/`
- `/login`
- `/register`
- `/favorites`
- `/profile`

后台：
- `/admin/login`
- `/admin/videos`
- `/admin/videos/new`
- `/admin/videos/:id/edit`
- `/admin/comments`

### 9. 状态与数据流

认证：
- 登录成功后将 token 保存在本地存储
- token TTL 固定为 `7 天`
- 页面初始化时请求 `/api/auth/me` 恢复用户态
- token 过期或鉴权失败时，前端清理本地 token 并跳转登录
- 不实现 refresh token、不做静默续期、不维护服务端 token 刷新状态

视频流：
- 首页使用游标分页拉取视频
- 首次请求不带游标
- 后续请求使用当前列表最后一条视频的 `(published_at, id)` 作为下一页游标
- 当前视频进入视口时自动播放
- 提前请求下一页或至少预加载下一条
- 前端去重以 `video.id` 为准，作为额外防御措施，但不依赖前端去重修正分页策略缺陷

互动：
- 点赞/收藏采用乐观更新
- 失败则回滚状态并提示
- 评论发送成功后插入列表顶部并更新评论数

后台上传：
- 文件先上传至服务器本地目录
- 服务端生成文件路径并写入数据库
- 删除视频时同步删除关联本地文件

### 10. 关键实现决策

- 不做 SSR，直接采用 SPA
- 不做个性化推荐，视频流为通用公共流
- 不使用偏移分页，Feed 统一采用游标分页
- Feed 游标固定使用 `(published_at, id)`，保证无限滚动期间新增数据不会造成已翻页数据重复或遗漏
- 不做 refresh token，认证仅依赖 `7 天` 有效期的 access token
- 不做复杂转码，默认要求上传 `MP4(H.264/AAC)` 可直接浏览器播放的文件
- 评论不做审核流，发布即显示；后台仅提供事后删除
- 后台与前台共用一套前端项目，通过路由区分
- 管理员账号由数据库初始化种子脚本生成
- 后端固定使用 `mysql2 + 原生 SQL`，不引入 ORM
- 项目文档和脚本默认使用 `npm`，不提供 `pnpm` / `yarn` 双套命令
- 项目运行时基线固定为 `Node 20.19.0`

### 11. 非功能要求

性能：
- 首页首屏接口控制在合理分页大小，例如 5 到 10 条
- 图片和视频启用懒加载
- 避免一次性拉取全部评论和全部视频

安全：
- 密码加密存储
- JWT 鉴权
- 上传文件类型与大小校验
- 评论内容做基础清洗与长度限制
- 管理接口必须做角色校验

可维护性：
- 前后端均按业务模块分层
- API 返回统一响应结构
- 错误处理中间件统一管理
- SQL 收敛在 repository 层，避免散落在路由处理函数中

## Important Public Interfaces

### 前端主要类型
- `User`
- `Video`
- `Comment`
- `AuthState`
- `PaginatedResponse<T>`
- `FeedCursor = { publishedAt: string; id: number }`

### 统一响应结构
- 成功：`{ success: true, data, message? }`
- 失败：`{ success: false, message, code? }`

### Feed 响应结构
- `items: Video[]`
- `nextCursor: { publishedAt: string; id: number } | null`
- `hasMore: boolean`

### 上传接口约束
- 字段：`title, description, tags, status, sortWeight, videoFile, coverFile`
- 视频和封面均为必填
- 文件大小限制在服务端配置中定义

### 环境接口约束
- Node 版本：固定 `20.19.0`
- 包管理器：固定 `npm`
- 数据库：固定复用本机 `MySQL80`
- 数据访问方式：固定 `mysql2`

## Test Plan

### 环境验证
- 使用 `Node 20.19.0` 能正常启动前后端项目
- 使用 `npm` 能完成依赖安装与脚本运行
- 能连接本机已运行的 `MySQL80`
- 不依赖 Docker 即可完成本地开发

### 功能测试
- 注册成功、重复用户名/邮箱失败
- 登录成功、密码错误失败
- 签发的 JWT 过期时间为 `7 天`
- 未登录可浏览视频，未登录点赞/评论/收藏时跳转登录
- 登录后点赞成功，再次点击可取消
- 登录后收藏成功，收藏页可见，再次点击可取消
- 评论发布成功并立即显示
- 用户只能删除自己的评论
- 管理员能上传视频、编辑视频、下架视频
- 下架视频不再出现在前台 feed
- 管理员可删除任意评论

### 分页测试
- 首次请求 `/api/videos` 返回首批数据和 `nextCursor`
- 使用返回的 `nextCursor` 请求下一页时，不重复上一页末尾数据
- 在用户滚动过程中插入新发布视频，不导致后续已翻页内容重复或漏失
- 当多条视频 `published_at` 相同，依赖 `id` 仍能稳定续页
- 到最后一页时 `nextCursor = null` 且 `hasMore = false`

### 交互测试
- 手机竖屏下首页视频全屏展示
- 上下滑切换视频时只有当前视频播放
- 评论弹层打开时不误触视频切换
- 返回首页后能恢复合理的滚动与播放状态

### 异常测试
- JWT 过期后访问受保护接口返回 401，前端清理登录态
- 视频文件格式不合法时上传失败
- 网络异常时点赞/收藏乐观更新回滚
- 评论发送失败时输入内容不丢失
- 视频资源失效时显示错误占位，不阻塞继续刷下一条

### 权限测试
- 非管理员访问后台管理接口返回 403
- 未登录访问收藏页和后台页跳转登录
- 普通用户无法调用管理员上传和删除接口

## Assumptions

- 使用单语言界面，默认中文
- 使用邮箱或用户名登录，不接入短信验证码
- JWT 仅作为 demo 阶段认证方案，固定有效期 `7 天`
- 不实现 refresh token、token 黑名单、单设备挤下线等扩展认证能力
- 视频上传后不做服务端转码，上传源文件需满足浏览器播放要求
- 初始部署为单机环境，本地磁盘存储足够支撑当前版本
- 后台仅供内部管理员使用，不做复杂审计与操作日志
- 桌面端只做基本适配，不追求桌面版沉浸刷视频体验
- 当前本机 MySQL 服务可继续长期复用，项目只需要新增业务库和业务账号
