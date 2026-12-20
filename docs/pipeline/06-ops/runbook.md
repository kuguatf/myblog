# Runbook · fang·notes

单机个人博客：一个 `next start` 进程、SQLite 单文件、上传图片落 `data/uploads/`。
所有命令都在项目根 `/Users/fang/Documents/Dev/myblog` 下执行。

## 快速定位

| 症状 | 先看什么 | 命令 |
|---|---|---|
| 浏览器打不开、连接被拒 | 进程在不在、端口有没有监听 | `bash docs/pipeline/06-ops/scripts/healthcheck.sh` |
| 页面能开但接口 500 / 503 | 数据库是否可读、磁盘是否满 | `curl -s localhost:3100/api/health`；`df -h .` |
| 后台登录永远 401，口令明明是对的 | `.env` 里 bcrypt 哈希的 `$` 有没有转义 | `grep -c '^ADMIN_PASSWORD_HASH=\\\$2b' .env` → 应为 1 |
| 后台改口令后进不去、或想退回初始口令 | 库里 `settings` 的 `auth` 行是否还在 | 见 F8 |
| 文章页返回 404 | 文章状态是不是草稿；slug 有没有拼错 | `sqlite3 data/blog.db "SELECT status,slug FROM posts ORDER BY updated_at DESC LIMIT 5;"` |
| 上传成功但图片裂开 | `DATA_DIR` 与读取时是不是同一个目录 | `ls -l data/uploads/$(date +%Y/%m)/` |
| mermaid 图不出、只看到一段源码 | 浏览器控制台有没有 chunk 加载失败；图语法是否写错 | 打开控制台看 `mermaid` 相关报错；对照 `03-code.md` 的「mermaid 图表支持」一节 |
| 归档页变慢、写入报 locked | WAL 文件是否异常膨胀 | `ls -lh data/blog.db*`；`sqlite3 data/blog.db "PRAGMA wal_checkpoint(TRUNCATE);"` |

## 失败模式

### F1 · 后台登录永远 401（`.env` 的 `$` 没转义）

- **症状**：口令确定正确，`/admin/login` 仍提示「账号或密码不正确」；服务日志里没有报错。
- **影响面**：只有后台（`/admin/**` 与写接口），读者侧一切正常。
- **判断**：
  ```bash
  grep '^ADMIN_PASSWORD_HASH=' .env | cut -c1-30      # 期望看到 ADMIN_PASSWORD_HASH=\$2b\$12\$
  ```
  看到的是 `$2b$12$…`（无反斜杠）就是本问题：Next 的 env 加载会做变量展开，`$2b`、`$12` 被当成变量名吃掉，哈希变成空串或残缺。
- **处置**：
  1. 把哈希里的每个 `$` 前面加一个反斜杠（`$2b` → `\$2b`），整行形如 `ADMIN_PASSWORD_HASH=\$2b\$12\$AbCd...`。
  2. 不想手改就跑向导重设口令：`bash docs/pipeline/06-ops/scripts/setup.sh`（自动转义）。
  3. 重启服务：`bash docs/pipeline/06-ops/scripts/service.sh restart`（或手动重跑 `npm run start`）。
- **验证**：
  ```bash
  curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:3100/api/auth/login \
    -H 'content-type: application/json' -d '{"username":"fang","password":"你的口令"}'
  ```
  期望 `200`。
- **事后**：改口令就走 `setup.sh`，别手写 `.env`；`.env.example` 里已写明这条坑。

### F2 · `SQLITE_BUSY: database is locked`

- **症状**：保存文章或接口 500，日志里 `SQLITE_BUSY`；或备份脚本报 locked。
- **影响面**：写请求（建/改/删文章、上传）失败，读者侧读通常还能用。
- **判断**：
  ```bash
  ls -lh data/blog.db*                                  # 有 -wal 且很大说明长时间没 checkpoint
  lsof data/blog.db | head                             # 谁在占用：应只有 next-server + 你自己的 sqlite3
  ```
- **处置**：
  1. 先确认没有第二个 `next start` 在跑：`pgrep -fl next-server`（多于 1 个就 `kill` 掉多的）。
  2. 手动 checkpoint 把 WAL 落盘并截断：
     ```bash
     sqlite3 data/blog.db "PRAGMA wal_checkpoint(TRUNCATE);"
     ```
  3. 仍 locked：停服务 → `bash docs/pipeline/06-ops/scripts/restore.sh --check backups/<最近一份>` 确认备份可用 → 按 runbook「回滚」恢复。
- **验证**：`/api/health` 返回 `{"status":"ok","db":"ok"}`，后台保存一篇文章成功。
- **事后**：`lib/shared/db.ts` 已设 `busy_timeout=5000`，若频繁出现说明有第二个进程在写同一份库（常见于误开了 `next dev`）。

### F3 · 服务没起来 / 端口 3100 被占用

- **症状**：`curl localhost:3100` 连接被拒；或 launchd 反复重启（`state = spawn scheduled`）。
- **影响面**：全站。
- **判断**：
  ```bash
  bash docs/pipeline/06-ops/scripts/service.sh status
  lsof -nP -iTCP:3100 -sTCP:LISTEN
  tail -n 40 logs/myblog.err.log 2>/dev/null || tail -n 40 /tmp/myblog-start.log
  ```
- **处置**：
  1. 端口被别的进程占：`lsof -ti tcp:3100 | xargs kill`，再 `service.sh restart`。
  2. 进程压根没起：先手动跑一次看真实报错：`npm run start`。常见是 `.env` 缺项（`env()` 会直接抛「环境变量校验失败 —— …」）。
  3. 改完 `.env` 必须重启进程才生效：`service.sh restart`。
- **验证**：`service.sh status` 显示 `state = running` 且有 `pid`，健康检查 200。
- **事后**：`KeepAlive` 已开，崩溃会自动拉起；启动失败要看 `logs/myblog.err.log`，不是 `/tmp`。

### F4 · 上传成功但图片 404

- **症状**：编辑器插入的图片地址 `/uploads/2026/12/xxxx.png` 打开是 404。
- **影响面**：文章里的图，读者侧同样看不到。
- **判断**：
  ```bash
  grep '^DATA_DIR=' .env                 # 写盘与读取都走这一个值
  ls -l data/uploads/*/*/ | tail -5      # 文件到底在不在
  ```
- **处置**：
  1. 文件不在：说明上传时 `DATA_DIR` 与服务现在读的不是同一个目录（改过 `.env` 没重启，或用不同 `DATA_DIR` 跑过 `next start`）。把文件挪到当前 `DATA_DIR/uploads/` 对应年月目录，或恢复备份里的 `uploads/`。
  2. 文件在仍 404：请求路径要带完整年/月，`/uploads/2026/12/x.png`；`app/uploads/[...path]` 会拒绝 `..` 与绝对路径，属预期。
- **验证**：浏览器打开图片地址返回 200 且能看到图。
- **事后**：备份脚本已把 `uploads/` 一起带走，恢复时两者必须同时回滚。

### F5 · 本该 404 的文章返回 200

- **症状**：访问不存在或未发布的 slug，HTTP 状态是 200 而不是 404（`curl -o /dev/null -w '%{http_code}'`）。
- **影响面**：SEO 与「草稿不外泄」的语义（US3-AC2）。
- **判断**：
  ```bash
  ls app/\(site\)/loading.tsx 2>/dev/null && echo "有 loading 边界 → 就是它"
  ```
- **处置**：`(site)` 段的 `loading.tsx` 会让 App Router 先 flush 外壳，把 `notFound()` 的 404 吞成 200。删掉该文件（见 `03-code.md` 偏差 1），重新构建并重启。
- **验证**：`curl -s -o /dev/null -w '%{http_code}\n' localhost:3100/posts/不存在的slug` 输出 `404`。
- **事后**：任何「加骨架屏」的改动都要重跑这条检查；`tests/api.test.mjs` 的 US3-AC2 已覆盖。

### F6 · 磁盘满导致写入失败

- **症状**：保存文章 500，日志 `SQLITE_FULL` 或 `ENOSPC`；上传接口 500。
- **影响面**：所有写操作；读还能用。
- **判断**：`df -h .`；`du -sh backups data/uploads`；`ls -lh data/blog.db*`。
- **处置**：
  1. 清旧备份：`ls -1d backups/*/ | head -n -5 | xargs rm -rf`（保留最近 5 份，确认最新的那份校验过）。
  2. 清 `data/blog.db-wal` 前先 `sqlite3 data/blog.db "PRAGMA wal_checkpoint(TRUNCATE);"`，不要直接删。
  3. 图片过大：检查 `data/uploads` 里最大的几张，必要时压缩后重新上传（同内容哈希会去重）。
- **验证**：`df -h .` 有可用空间，后台保存成功。
- **事后**：把备份目录指到 NAS：`backup.sh /Volumes/nas/blog-backups`，并在 crontab/launchd 里定时跑。

### F7 · mermaid 图不出，只显示一段源码或红字

- **症状 A**：页面里图的位置显示的是等宽源码（`graph TD …`），没有画出来。
- **判断 A**：源码态说明客户端渲染没跑——F12 控制台若报 chunk 404 / `Failed to fetch dynamically imported module`，是部署后旧页面还在引用老的 chunk 文件名（`next build` 后旧 chunk 已删）。强刷一次即可；反复出现则查 CDN/反代有没有缓存 HTML。
- **症状 B**：图的位置是红字「图表语法有误：…」。
- **判断 B**：这是单块隔离，坏图不影响整页。按报错的行列号改那一块；常见是标签里有 `[]`、`-->` 漏写、`sequenceDiagram` 消息里用了中文冒号以外的符号。
- **症状 C**：`div.mermaid` 里根本没有 svg，也没有红字，控制台无报错。
- **判断 C**：客户端 JS 整体没执行（CSP、代理剥了 script、无 JS 环境）。mermaid 走的是动态 import，不依赖外网 CDN，检查反代是否改写了 `/_next/static/*`。
- **验证**：刷新后 `document.querySelectorAll('div.mermaid svg').length` 等于正文里的图数量；暗色主题下重画后文字应变成浅色（`data-src` 还原重画，不是改 svg 颜色）。
- **事后**：新增自定义图形类型前先确认 `mermaid` 13 支持；不支持的语法会稳定落进症状 B。

### F8 · 后台口令忘了 / 改完登不进去

- **机制**：口令哈希有两个来源——`settings` 表里 `key='auth'` 的 `passwordHash`（后台改过就有），否则 `.env` 的 `ADMIN_PASSWORD_HASH`。两者都不对才会 401。
- **症状 A**：后台改完口令，另一台设备被踢了，这是**预期行为**（`sessionEpoch` +1 让旧 Cookie 失效）。
- **症状 B**：口令忘了，`.env` 里那份也记不得。
  - 处置：删掉库里那行，退回 `.env` 的口令。
    ```
    sqlite3 data/blog.db "DELETE FROM settings WHERE key='auth';"
    ```
    然后按 F1 确认 `.env` 的哈希是转义过的 `\$2b\$12`。
  - 如果 `.env` 也不记得，用 `node -e 'console.log(require("bcryptjs").hashSync("新口令",12))'` 生成，按 `\$` 转义写回 `.env`，重启服务。
- **症状 C**：只想确认现在到底用哪份口令：`sqlite3 data/blog.db "SELECT key, updated_at FROM settings;"`，有 `auth` 行就说明库里那份在生效。
- **验证**：`curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:3100/api/auth/login -H 'content-type: application/json' -d '{"username":"fang","password":"新口令"}'` 输出 `200`。
- **注意**：改口令后**当前这台**会自动换发新 Cookie，不会掉线；掉线的是其它设备。

## 回滚

1. 选一份备份并演练（不改任何文件）：
   ```bash
   bash docs/pipeline/06-ops/scripts/restore.sh --check backups/20261221-003000
   ```
   看到 `integrity_check: ok` 才继续。
2. 真恢复（会二次确认，先把现状挪到 `data.broken-<时间戳>`）：
   ```bash
   bash docs/pipeline/06-ops/scripts/restore.sh backups/20261221-003000
   ```
3. 恢复后一致性检查：健康检查 200；`/admin` 文章数与备份时一致；随机打开 3 篇文章看图片是否都在。
4. 确认无误后才删 `data.broken-*`。

## 升级路径

自己 10 分钟处理不了时，把这些一起带上再求助：

- 出问题的时间范围（精确到分钟）
- `bash docs/pipeline/06-ops/scripts/healthcheck.sh` 的完整输出
- `logs/myblog.err.log` 里对应时间段的 30 行
- 最近一次改动：改过哪些文件/哪些 `.env` 键（只给键名，不给值）
- `bash docs/pipeline/06-ops/scripts/restore.sh --check <最近备份>` 的输出
