# 06-ops · 运维

单机个人博客的运维配套：一个向导负责「装起来」，四支脚本负责「跑得住」，一本 runbook 负责「出事了怎么办」。

## 环境表

| 项 | 值 |
|---|---|
| 主机 | macOS（Apple Silicon），本机运行 |
| 运行时 | Node 22+（实测 v22.23.2），npm 10.9.8 |
| 端口 | 3100（`npm run start` / launchd 均用此端口） |
| 进程模型 | 单进程 `next start`，无 worker、无反向代理 |
| 存储 | SQLite 单文件 `data/blog.db`（WAL）+ 上传 `data/uploads/<yyyy>/<mm>/` |
| 进程管理 | launchd 用户级 Agent，标签 `io.myblog.web`，开机自启 + 崩溃拉起 |
| 日志 | `logs/myblog.out.log`、`logs/myblog.err.log`（launchd）；手动跑时看 `/tmp/myblog-start.log` |
| 备份位置 | 默认 `backups/<时间戳>/`，建议改到 NAS：`backup.sh /Volumes/nas/blog-backups` |

## 脚本清单

| 脚本 | 作用 | 会不会改状态 |
|---|---|---|
| `scripts/setup.sh` | 首次部署向导：设账号口令（自动生成 bcrypt 哈希并转义 `$`）、生成 AUTH_SECRET、写 SITE_URL/DATA_DIR、引导构建与自检、可选装 launchd | 写 `.env`；装服务需你确认 |
| `scripts/backup.sh` | SQLite `.backup` 热备份 + `uploads/` 同步 + `integrity_check` + 轮转（默认留 14 份） | 只写备份目录 |
| `scripts/restore.sh` | 恢复；`--check` 只演练不落地 | 真恢复会停服务、移动数据 |
| `scripts/healthcheck.sh` | 探 `/api/health`；失败时打印端口、进程、日志尾、库体积与 `integrity_check`、磁盘、`.env` 键名 | 只读 |
| `scripts/service.sh` | launchd 安装/重启/卸载/状态 | `install`/`uninstall` 需你确认 |

一次典型的日常：

```bash
bash docs/pipeline/06-ops/scripts/healthcheck.sh     # 看一眼
bash docs/pipeline/06-ops/scripts/backup.sh          # 备份
bash docs/pipeline/06-ops/scripts/service.sh restart # 改完 .env 或换版本
```

## 危险动作清单

| 动作 | 命令 | 同意卡状态 |
|---|---|---|
| 用备份覆盖现有数据库与图片 | `restore.sh <备份目录>` | 脚本内二次确认（输入 `y`）；执行前强制 `integrity_check` |
| 停止服务并删除 launchd plist | `service.sh uninstall` | 脚本内二次确认；只删 `~/Library/LaunchAgents/io.myblog.web.plist` 一个文件 |
| 删除旧备份 | `backup.sh` 的轮转 | 只删 `backups/<时间戳>` 形态的目录，不碰其他路径 |
| 删除 `data.broken-*` | `rm -rf data.broken-*` | 无自动删除，人工判断后才动 |
| 改 `AUTH_SECRET` | 改 `.env` 后重启 | 会使所有已登录会话失效 |

## 密钥键名表

只列键名，值一律不落文档、不进对话、不进 git（`.gitignore` 已忽略 `.env`）。

| 键 | 用途 | 生成方式 | 写入后的校验 |
|---|---|---|---|
| `ADMIN_USER` | 唯一管理员用户名 | 自定，默认 `fang` | 登录接口 200 |
| `ADMIN_PASSWORD_HASH` | bcrypt(cost 12) 哈希（**后台改过口令后以库里为准，这份是初始口令/救援通道**） | `node -e 'console.log(require("bcryptjs").hashSync("口令",12))'`，每个 `$` 写成 `\$` | `grep -c '^ADMIN_PASSWORD_HASH=\\\$2b' .env` 应为 1；登录接口 200 |
| `AUTH_SECRET` | 会话 JWT 的 HS256 密钥 | `node -e 'console.log(require("crypto").randomBytes(48).toString("base64"))'`（≥32 字节） | 能登录且刷新页面不掉登录 |
| `SITE_URL` | RSS 与分享卡片里的绝对地址 | 你的真实访问地址 | `/rss.xml` 里 `<link>` 指向它 |
| `DATA_DIR` | 数据库与上传目录 | 默认 `data` | `ls $DATA_DIR/blog.db` 存在，且重启后文章数不变 |

统一校验一条命令（不打印任何值）：

```bash
bash docs/pipeline/06-ops/scripts/healthcheck.sh && \
  grep -c '^ADMIN_PASSWORD_HASH=\\\$2b' .env && \
  node -e 'const s=require("fs").readFileSync(".env","utf8");const k=[...s.matchAll(/^([A-Z_]+)=/gm)].map(m=>m[1]);console.log("keys:",k.join(","))'
```

## 密钥泄漏处置

`.env` 只在仓库根、权限 0600、不进 git。一旦怀疑泄漏（误提交、贴进聊天、备份外泄）：

1. **换 AUTH_SECRET**：所有旧会话立即失效。
   ```bash
   bash docs/pipeline/06-ops/scripts/setup.sh   # 走到 Stage 2 直接回车即重新生成
   bash docs/pipeline/06-ops/scripts/service.sh restart
   ```
2. **换管理员口令**：同向导 Stage 1 重设（哈希会重新生成并转义）。
3. **查历史泄漏面**：`grep -r "ADMIN_PASSWORD_HASH" --include="*.md" --include="*.log" . | grep -v example`，把命中的文件过 `docs/pipeline/06-ops/scripts/../..` 之外的路径清掉；确认 `git check-ignore -v .env` 有输出。
4. **看是否有异常登录**：`grep "POST /api/auth/login" logs/myblog.out.log | tail -50`，异常来源 IP 只能靠前面的反代/审计日志，本机部署没有内置审计。
5. 把处理过程记进 `docs/pipeline/state.md` 的变更日志。

## 告警

见 `alerts/README.md`：用 launchd 每 5 分钟跑一次 `healthcheck.sh --quiet`，连续 2 次失败写一份告警文件，并把摘要塞进通知中心。
