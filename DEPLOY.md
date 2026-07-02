# 动漫高手上线部署

本项目当前上线目标是单服务器 Docker Compose：Nginx 提供前端静态文件并反代 `/api`，API Gateway 运行 Node/Fastify，PostgreSQL 使用命名卷持久化。

## 1. 准备服务器

- 安装 Docker 与 Docker Compose。
- 将域名 A 记录指向服务器公网 IP。
- 开放 80 和 443 端口。当前仓库先提供 HTTP/Nginx 容器，HTTPS 可在宿主机 Nginx、Certbot 或后续 Caddy/Traefik 上接入。

## 2. 配置环境变量

复制模板：

```powershell
Copy-Item infra/.env.production.example infra/.env.production
```

必须修改：

- `POSTGRES_PASSWORD`
- `JWT_SECRET`
- `ADMIN_PASSWORD`，或改用 `ADMIN_PASSWORD_HASH`
- `CORS_ORIGIN` 为真实域名，例如 `https://anime.example.com`

不要提交 `infra/.env.production`。

## 3. 构建与校验

```powershell
npm run build
docker compose --env-file infra/.env.production -f infra/docker-compose.prod.yml config
```

首次初始化数据库：

```powershell
docker compose --env-file infra/.env.production -f infra/docker-compose.prod.yml --profile setup run --rm db-setup
```

启动：

```powershell
docker compose --env-file infra/.env.production -f infra/docker-compose.prod.yml up -d --build
```

检查：

```powershell
docker compose -f infra/docker-compose.prod.yml ps
```

访问：

- 首页：`http://服务器IP/`
- 健康检查：`http://服务器IP/health`
- API 统计：`http://服务器IP/api/stats`

## 4. 备份与恢复

备份数据库：

```powershell
docker compose --env-file infra/.env.production -f infra/docker-compose.prod.yml exec postgres pg_dump -U anime_master anime_master > anime_master_backup.sql
```

恢复前先停止写入流量，再导入：

```powershell
Get-Content anime_master_backup.sql | docker compose --env-file infra/.env.production -f infra/docker-compose.prod.yml exec -T postgres psql -U anime_master anime_master
```

## 5. 发布流程

1. 本地 `npm run build` 通过。
2. 题库校验通过：无禁用作品、无重复题干、每类题超过 100。
3. `docker compose ... config` 通过。
4. 服务器执行 `up -d --build`。
5. 打开首页、开始答题、提交排行榜、管理员登录各走一遍。
6. 确认远程图片正常加载。

## 当前限制

- 当前 API Gateway 运行时仍使用内存题库和排行榜，PostgreSQL schema 与 seed 已准备，但答题会话、排行榜和后台修改还没有完全切到数据库持久化。公开上线前如需保留长期排行榜，应先完成 API 的 Prisma 持久化改造。
- 动漫相关远程图片依赖上游站点可访问性。正式公开站点建议后续加入图片缓存、下架机制和素材来源记录。
