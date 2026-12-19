# 苏南船舶部署与运维

生产环境在单机 `/srv/sunan` 下运行，使用 [docker-compose.yml](docker-compose.yml) 和服务器上的 `/srv/sunan/deploy/.env`。`docker-compose.prod.yml` 是早期快照。SSH 示例中的密钥路径按本机实际位置替换。

- [服务器、域名和挂载](server-inventory.md) · [新服务器初始化](bootstrap-server.md) · [环境变量](environment-variables.md)
- [发布、健康检查和回滚](deployment-runbook.md) · [备份与恢复](backup-restore.md) · [排障](troubleshooting.md)
- [证书与续期](tls-letsencrypt.md) · [企业微信与回调 IP 同步](wecom-operations.md) · [Nginx 配置](nginx/sunan.conf)

## 生产数据与配置

- PostgreSQL、Redis、OSS 数据和生产配置在删除、重建、清空或恢复覆盖前需先备份并获得明确确认。常规发布不删除数据目录，不运行 `docker compose down -v`、`docker volume rm` 或 `docker system prune -a --volumes`。
- 修改生产配置前备份原文件，命令为 `cp /srv/sunan/deploy/.env /srv/sunan/deploy/.env.bak-$(date +%Y%m%d%H%M%S)`。密钥、密码、Token 和配置原文不进入仓库或日志。
- 在服务器上检查敏感变量时，以下命令仅显示变量名与设置状态。

```bash
set -e
test -r /srv/sunan/deploy/.env
for key in DB_PASSWORD REDIS_PASSWORD OSS_ACCESS_KEY_SECRET JWT_SECRET WECOM_AGENT_SECRET WECOM_CALLBACK_TOKEN WECOM_ENCODING_AES_KEY; do
  if grep -q "^${key}=." /srv/sunan/deploy/.env; then
    echo "${key}=SET"
  else
    echo "${key}=EMPTY"
  fi
done
```

## 发布检查

- 发布前后检查容器状态。镜像在本地构建为 `linux/amd64`，上传校验后按服务切换，生产服务器不构建镜像。Nginx 配置先通过 `nginx -t` 再重载。
- API、Web、数据库、Redis 健康，Nginx 和 OSS 运行中。API 的 `/api/health` 与 `/api/health/ready` 成功，前端首页返回 HTTP 200。
- 证书变动后核对有效期和域名。企业微信回调变动后核对 `sunan-wecom-callback-ip-sync.timer` 及回调 URL 校验结果。
