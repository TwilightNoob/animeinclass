# 动漫高手

一个给动漫爱好者准备的在线答题站：填空、多图选择、色块猜图，最后还能把成绩留在排行榜上。

![动漫高手首页背景](apps/web/src/assets/home/home-anime-bg.png)

## 为什么会有这个项目

我一直觉得，动漫问答不应该只是“角色叫什么”或者“这部作品是哪一年播的”。真正好玩的，是看到一小块画面就认出作品，是把几个角色从一堆图片里挑出来，也是脑子里明明知道答案、却差一个字怎么都想不起来的那几秒。

所以做了这个项目。它不是一张做完就结束的静态题单，而是一套可以继续加题、审核答案、记录成绩并长期运行的小型答题系统。

## 现在可以玩什么

- 随机混合题局：每次从统一题库中抽取填空题、选择题和色块题。
- 模糊答案匹配：支持中文别名、标点清理和答案分组，少一点“答案明明对了却判错”的挫败感。
- 多图多选：正确选项按项计分，选对一部分也能拿到对应分数。
- 色块猜图：图片会随着尝试逐步揭开，越早认出来越有成就感。
- 排行榜：完成答题后留下昵称，和其他玩家比一比。
- 答案建议：如果你认为自己的答案也该算对，可以直接提交给管理员审核。
- 管理后台：查看、启停和修改题目，处理玩家提交的答案建议。

仓库自带的种子数据目前包含 64 部作品、39 个角色和 436 道题，三种题型都超过 100 道。

## 技术栈

- 前端：React 19、TypeScript、Vite
- API：Fastify、JWT、Zod
- 数据库：PostgreSQL、Prisma
- 部署：Docker Compose、Nginx
- 仓库结构：npm workspaces monorepo

项目主要目录如下：

```text
apps/web                 React 答题页面
packages/shared          题型、计分、答案匹配与种子数据
services/api-gateway     对外 API、会话、排行与管理功能
services/content-service 内容服务边界
services/quiz-service    答题服务边界
services/importer        内容导入工具
prisma                   数据模型与数据库初始化
infra                    Docker Compose 与 Nginx 配置
```

## 在本地跑起来

需要 Node.js 22 和 npm。

```bash
git clone https://github.com/TwilightNoob/animeinclass.git
cd animeinclass
npm install
npm run build
```

先启动 API：

```bash
npm run dev:api
```

再打开另一个终端启动前端。PowerShell：

```powershell
$env:VITE_API_BASE_URL="http://127.0.0.1:3000"
npm run dev
```

Bash：

```bash
VITE_API_BASE_URL=http://127.0.0.1:3000 npm run dev
```

然后访问 `http://127.0.0.1:5173`。

本地不配置 `DATABASE_URL` 时，API 会使用内存数据，适合快速预览；服务重启后，答题记录和排行榜也会重置。

## 用 Docker 部署

生产环境会启动 PostgreSQL、API Gateway 和 Nginx Web 三个服务。

```bash
cp infra/.env.production.example infra/.env.production
```

打开 `infra/.env.production`，至少替换以下配置：

```dotenv
POSTGRES_PASSWORD=数据库强密码
JWT_SECRET=足够长的随机字符串
ADMIN_USER=admin
ADMIN_PASSWORD=管理员强密码
CORS_ORIGIN=https://你的域名
COOKIE_SECURE=true
```

第一次部署时初始化数据库：

```bash
docker compose \
  --env-file infra/.env.production \
  -f infra/docker-compose.prod.yml \
  --profile setup \
  run --rm db-setup
```

构建并启动：

```bash
docker compose \
  --env-file infra/.env.production \
  -f infra/docker-compose.prod.yml \
  up -d --build
```

检查服务：

```bash
curl http://127.0.0.1/health
curl http://127.0.0.1/api/stats
```

更完整的环境变量、备份和发布说明见 [DEPLOY.md](DEPLOY.md)。正式开放站点前，建议配置域名、HTTPS，并确认服务器只开放必要端口。

## 开发与校验

```bash
npm run build
```

题型和计分逻辑主要在 `packages/shared`，页面在 `apps/web`，公开接口与后台接口集中在 `services/api-gateway`。如果只是改文案或样式，从前端目录开始看通常最快。

需要更新 Bangumi 导入数据时，可以单独运行：

```bash
npm run fetch:bangumi
```

## 想一起完善它？

欢迎提 Issue，也欢迎直接提交改动。新题最好写得像一个动漫迷真的会拿来考朋友的问题，并尽量补充可接受的别名；涉及图片时，也请留意来源是否稳定、是否允许使用。

这个项目还会继续长大。题库、视觉效果、导入工具和部署体验都有很多可以慢慢打磨的地方。如果它刚好让你和朋友多聊了几句喜欢的作品，那它就已经完成了一件很不错的事。

## 说明

这是一个非官方的动漫问答项目。作品名称、角色和相关素材的权利归各自权利方所有；公开部署或二次使用时，请自行确认素材授权与当地法规要求。
