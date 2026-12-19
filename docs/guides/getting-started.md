# 本地开发与测试

仓库使用 Node.js 20.x、pnpm 10.33.0 和 Docker Compose。前端在 [apps/web/src](../../apps/web/src/)，后端在 [apps/api/src](../../apps/api/src/)。

## 首次启动

在仓库根目录安装依赖并生成缺少的本地配置文件。已有的 `.env` 不会被覆盖。

```bash
pnpm install
make ensure-api-env ensure-web-env
```

在 `apps/api/.env` 和 `apps/web/.env` 填写本地数据库、JWT、企业微信和 API 配置。H5 使用真实后端和企业微信认证，OAuth 与 JS-SDK 联调需要[已登记的可信域名](wecom-dev-setup.md)。

```bash
make db-up
make migration-run
make seed
```

在两个终端分别启动服务。

| 服务 | 命令 | 默认地址 |
|---|---|---|
| NestJS API | `make start-api` | http://127.0.0.1:3000 |
| React / Vite | `make dev` | http://127.0.0.1:5173 |

`make db-down` 停止本地 PostgreSQL 和 Redis 并保留数据。**`make db-reset` 会删除本地数据卷并重建。**

## 构建与测试

| 范围 | 命令 |
|---|---|
| 前后端构建 | `pnpm build` |
| 前端单元与组件测试 | `make test-web` |
| 后端静态检查 | `pnpm lint` |
| 后端单元测试 | `pnpm test:unit` |
| 后端集成测试 | `pnpm test:integration` |
| 单个集成测试文件 | `pnpm --filter api test:integration --runTestsByPath test/workbench.integration.spec.ts` |

[集成测试](../../apps/api/test/pg-test-container.ts)在独立 PostgreSQL 容器中执行 TypeORM 迁移。默认使用本地的 `postgres:16-alpine` 镜像，首次可用 `TEST_POSTGRES_PULL=true pnpm test:integration` 允许拉取。外部服务由测试替身隔离，企微客户端行为见[真机回归清单](../specs/wecom/real-device-regression-matrix.md)。
