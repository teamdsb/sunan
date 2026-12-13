# 仓库指南

## 项目简介

苏南船舶管理系统在企业微信 H5 中为岸基人员与船员提供我的、办事、采购管理和工作平台。采购默认走系统内审批，明确启用的业务接企微原生审批。关键流程包括采购申报与月报、证照换证提醒、船舶自查整改。核验需求时区分代码实现、本地验证与生产验收。

## 常用命令

在根目录使用 Node 20.x 和 pnpm 10.33.0。安装 `pnpm install`，启动数据库 `make db-up`，迁移与初始化 `make migration-run`、`make seed`。前后端分别运行 `make dev`、`make start-api`。构建 `pnpm build`，检查 `make test-web`、`pnpm test:unit`、`pnpm test:integration`、`pnpm lint`。

## 仓库 map

- React / Vite / Ant Design 前端在 `apps/web/src/`，路由在 `router/`。NestJS / TypeORM 后端在 `apps/api/src/`，迁移在 `database/`，集成测试在 `apps/api/test/`。
- 原始需求见 `docs/需求文档.md`，文档导航见 `docs/README.md`。仅在接口、业务决策或发布流程改变时更新对应说明。
- 单机 Docker Compose 部署以 `deploy/` 为准。后台任务运行在 API 内。生产操作参考 `deploy/deployment-runbook.md` 和 `deploy/backup-restore.md`。

## 追加内容 pattern

后续工作约定按“主题小节 → 可执行规则”的形式追加在本节；保持本文只有项目简介、常用命令、仓库 map 和追加内容 pattern 四部分。

### 测试

对于可逆、影响较小的改动，不要编写只是复刻实现的测试。如果决定使用测试验证工作，应确保测试有实际意义，且确实是验证实现所必需的。

运行与改动相适应的测试，并完成必要检查。检查通过后，只有新增改动、测试失败或尚未解决的问题确实需要时，才扩大或重复测试；否则继续推进任务直至完成。

### 解释代码

使用通俗语言，避免堆砌术语；仅在有助于向用户说明思路或工作内容时引用技术细节。清晰、连贯地解释复杂概念，并根据用户的问题和上下文调整表达，使其符合用户已有的背景知识。

### 子代理调度

无论是主代理还是子代理，只要把任务并行委派给其他代理可以节省时间或提高质量，就应使用 collaboration 工具进行委派。

发给其他代理的消息和最终答复都可能由人阅读，应清晰易读，单词及数字之间保留必要空格。

创建子代理时，大多数任务优先使用 `gpt-6.1-sol`。
