---
status: current-source
owner: architecture
updated: 2026-05-04
replaces: []
replaced_by: []
---
# 系统架构概览

## 整体架构

企业微信 H5 中运行 React SPA，由 NestJS API 提供认证、业务、文件和企业微信集成服务。PostgreSQL 保存业务数据，Redis 保存短期缓存与任务锁，生产 MinIO 保存文件。定时扫描和任务处理运行在 API 内，实际部署见 [部署架构](deployment.md)。

## 四大板块

| 板块 | 路由前缀 | 里程碑 | 定位 |
|---|---|---|---|
| 我的 | `/my` | M1 | 个人与企业资料中心 |
| 办事 | `/office` | M2 | 统一服务端口入口 |
| 采购管理 | `/procurement` | M3 | 采购审批与统计 |
| 工作平台 | `/workbench` | M4 | 部门业务承载 |

## 认证与授权流程

```
用户打开企业微信应用
        │
        ↓
React SPA 初始化
        │
        ├── 未认证 ──→ 重定向到企业微信 OAuth2
        │                     │
        │            企业微信颁发 code
        │                     │
        │            后端 /auth/wecom/callback
        │                     │
        │            换取 UserId → 生成 JWT
        │                     │
        └── 已认证 ←─── 存储 JWT (localStorage)
                │
                ↓
        路由权限检查 (基于职务/部门)
                │
                ↓
           渲染对应模块
```

## 文件上传流程（私有对象存储）

```
前端                后端                 对象存储
  │                  │                      │
  │  POST /files/presign                    │
  │─────────────────→│                      │
  │                  │  生成预签名 URL        │
  │                  │─────────────────────→│
  │                  │  返回 presignedUrl    │
  │←─────────────────│                      │
  │                  │                      │
  │  直接 PUT 文件到对象存储                     │
  │─────────────────────────────────────────→
  │                  │                      │
  │  POST /files/callback (oss_key, meta)   │
  │─────────────────→│                      │
  │                  │  写入文件元数据到 DB   │
  │                  │                      │
  │  返回 fileRecord  │                      │
  │←─────────────────│                      │
```

## 证书到期提醒流程

```
NestJS @Cron('0 9 * * *')  每日 09:00 执行
        │
        ↓
查询 certificates 表
找出 expiry_date 在提醒阈值内的记录
（证书: 30天内，合同: 90天内）
        │
        ↓
对比 certificate_reminders 表
确定新增/更新的提醒记录
        │
        ↓
写入 certificate_reminders（status: pending）
        │
        ↓
调用企业微信消息推送 API
发送应用消息给相关负责人
        │
        ↓
更新 certificate_reminders（status: sent）
```

## 部署架构

详见 `docs/architecture/deployment.md`。

## 安全模型

详见 `docs/architecture/security.md`。
