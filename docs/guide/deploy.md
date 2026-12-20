# 部署与运维

目标机器：一台常年开着的 Mac（或 Linux 小机器），单进程 `next start`，SQLite 存数据，无外部依赖服务。

## 0. 目录与端口约定

| 项 | 值 |
|---|---|
| 应用目录 | 仓库根（示例 `/Users/fang/Documents/Dev/myblog`） |
| 端口 | **3100**（`npm run dev/start` 与 launchd 都按这个来） |
| 数据 | `data/blog.db`（WAL，同目录还有 `-wal` / `-shm`）、`data/uploads/yyyy/mm/` |
| 备份 | `backups/<时间戳>/`（`KEEP` 默认保留 14 份） |
| 日志 | `logs/myblog.out.log`、`logs/myblog.err.log`（launchd 模式下才有） |
| launchd 标签 | `io.myblog.web` → `~/Library/LaunchAgents/io.myblog.web.plist` |
| 脚本 | `docs/pipeline/06-ops/scripts/` 下 5 支：`setup.sh` `service.sh` `backup.sh` `restore.sh` `healthcheck.sh` |

## 1. 首次部署

```bash
cd /path/to/myblog
npm install
bash docs/pipeline/06-ops/scripts/setup.sh   # 账号口令 + AUTH_SECRET + SITE_URL + DATA_DIR，并跑一次构建自检
```

`setup.sh` 会把口令哈希里的每个 `$` 写成 `\$`——**别手改这一步**，漏转义就是「登录永远 401」（runbook F1）。

构建与手动启动：

```bash
npm run build
npm run start          # 前台跑，Ctrl+C 停
```

## 2. 换端口 / 换域名

- 端口：`PORT=3200 bash docs/pipeline/06-ops/scripts/service.sh install`，同时改 `SITE_URL`。
- 域名：`.env` 的 `SITE_URL=https://notes.example.com`（RSS 里的绝对链接、`metadataBase` 用它）。
- 反向代理（示例 Caddy）：

```
notes.example.com {
    reverse_proxy 127.0.0.1:3100
}
```

Nginx 等价配置：`proxy_pass http://127.0.0.1:3100;`，并加 `proxy_set_header Host $host;`。
**别缓存 HTML**：静态资源在 `/_next/static/`（带内容哈希，可长缓存），HTML 必须回源，否则升级后旧页面会引用已删除的 chunk（表现就是 mermaid 不出图、页面白屏）。

## 3. 装成开机自启服务（launchd）

```bash
bash docs/pipeline/06-ops/scripts/service.sh status      # 看标签/plist/进程/健康
bash docs/pipeline/06-ops/scripts/service.sh install     # 生成 plist 并加载（会先要你确认）
bash docs/pipeline/06-ops/scripts/service.sh restart     # 改完 .env 或换版本后重启
bash docs/pipeline/06-ops/scripts/service.sh uninstall   # 卸载并删 plist（会先确认）
```

只动 `~/Library/LaunchAgents/io.myblog.web.plist` 一个文件与 `io.myblog.web` 一个标签，不需要 sudo。
装完先 `curl -s localhost:3100/api/health` 确认 `{"status":"ok"}`。

Linux 换 systemd 也行，关键是：`WorkingDirectory` 指向仓库、`ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -p 3100`、`Restart=always`、环境变量从 `.env` 读（或 `EnvironmentFile`）。

## 4. 备份与恢复

```bash
bash docs/pipeline/06-ops/scripts/backup.sh                    # → backups/<时间戳>/，做完 integrity_check
KEEP=30 bash docs/pipeline/06-ops/scripts/backup.sh            # 保留 30 份
bash docs/pipeline/06-ops/scripts/backup.sh /Volumes/nas/blog  # 直接写到 NAS
```

备份内容：`blog.db` 的 SQLite 热备份（`.backup` API，WAL 里没 checkpoint 的页也会带上）+ `uploads/` 同步 + 校验 + 轮转。**服务运行中也能跑**，只读数据库。

恢复，先演练：

```bash
bash docs/pipeline/06-ops/scripts/restore.sh --check backups/20261221-003000
bash docs/pipeline/06-ops/scripts/restore.sh backups/20261221-003000   # 真恢复，二次确认
```

真恢复会：停 launchd 服务 → 把现状挪到 `data.broken-<时间戳>`（不删）→ 覆盖数据库与图片 → 重启 → 健康检查。

定时备份（crontab 示例，每天 3:00）：

```
0 3 * * * cd /path/to/myblog && bash docs/pipeline/06-ops/scripts/backup.sh >/dev/null 2>&1
```

## 5. 清理

- **图片**：删文章不删图片。确认没被引用的可以删：`sqlite3 data/blog.db "SELECT content FROM posts WHERE content LIKE '%/uploads/2026/11/%'"` 交叉核对后再 `rm`。
- **旧备份**：`ls -1d backups/*/ | head -n -5 | xargs rm -rf`（保留最近 5 份，确认最新那份校验过再删）。
- **日志**：`logs/*.log` 可以定期 `: > logs/myblog.out.log` 清空（launchd 不会自动轮转）。
- **WAL 膨胀**：`sqlite3 data/blog.db "PRAGMA wal_checkpoint(TRUNCATE);"`，别直接删 `-wal`。

## 6. 升级与回滚

```bash
# 升级
bash docs/pipeline/06-ops/scripts/backup.sh
git pull            # 或覆盖代码（不含 data/ .env）
npm install
npm run build
bash docs/pipeline/06-ops/scripts/service.sh restart
curl -s localhost:3100/api/health

# 回滚
bash docs/pipeline/06-ops/scripts/restore.sh --check backups/<升级前那份>
bash docs/pipeline/06-ops/scripts/restore.sh backups/<升级前那份>
```

升级前后各跑一次 `node --test tests/*.test.mjs`（需要先 `npm run build`）最稳。

## 7. 探活与告警

```bash
bash docs/pipeline/06-ops/scripts/healthcheck.sh          # 健康退出 0，不健康退出 1
bash docs/pipeline/06-ops/scripts/healthcheck.sh --quiet  # 只报异常，适合定时任务
```

不健康时会自动取证：端口占用、进程、日志尾、库与 WAL 体积、`integrity_check`、磁盘余量、`.env` 键名（不打印值）。

定时探活 + 失败两次才告警（避免抖动）：

```
*/5 * * * * cd /path/to/myblog && bash docs/pipeline/06-ops/alerts/watch.sh >/dev/null 2>&1
```

`alerts/watch.sh` 连续两次失败触发 `ALERT`，恢复后触发 `RECOVERED`，替换成你的通知方式（钉钉/飞书/邮件）只需要改它的最后一段。

## 8. 出事了

先看 [`../faq.md`](../faq.md)，再到 `docs/pipeline/06-ops/runbook.md`：F1 登录 401、F2 `SQLITE_BUSY`、F3 服务没起、F4 图片 404、F5 404 被吞成 200、F6 磁盘满、F7 mermaid 不出图、F8 口令忘了。

## 9. 安全清单

- [ ] 跑过 `setup.sh`，口令不是 `changeme123`
- [ ] `.env` 不在版本库里（`.gitignore` 已包含）
- [ ] `AUTH_SECRET` ≥32 字节且只有这台机器知道；换掉它 = 全员登出
- [ ] 后台只在内网或经反代 + HTTPS 暴露；`/admin` 未登录一律 307 到登录页
- [ ] 备份目录可用、最近一份能通过 `restore.sh --check`
- [ ] 知道「改口令后旧会话立即失效」是预期行为
