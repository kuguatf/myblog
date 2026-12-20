# 常见问题

每条都是「症状 → 原因 → 处置」。更细的取证步骤与命令在 `docs/pipeline/06-ops/runbook.md`（F1–F8）。

## 登录一直 401（口令明明是对的）

**原因**：`.env` 里 `ADMIN_PASSWORD_HASH=$2b$12$...` 的 `$` 被当成变量展开，哈希已经被改坏。这是本项目最容易踩的坑。

**处置**：

```bash
grep -c '^ADMIN_PASSWORD_HASH=\\\$2b' .env    # 应为 1，输出 0 就是没转义
node -e 'console.log(require("bcryptjs").hashSync("你的口令",12).replace(/\$/g,"\\$"))'
# 用输出整行替换 ADMIN_PASSWORD_HASH=，然后重启服务
```

改完 `restart` 一次（`.env` 改动不会热加载）。如果后台改过口令、以库里为准，见下一条。

## 改完口令进不去，或者忘了口令

口令有两个来源：`settings` 表里 `key='auth'` 的哈希优先，没有才用 `.env`。

```bash
sqlite3 data/blog.db "SELECT key, updated_at FROM settings;"     # 有 auth 行说明库里那份在生效
sqlite3 data/blog.db "DELETE FROM settings WHERE key='auth';"     # 删掉即退回 .env 的口令
```

另外：改口令后**其它设备**被登出是预期行为（会话代次 +1），当前这台会自动续上。

## 图片 404 / 图裂开

**原因**：`DATA_DIR` 与实际存图目录不一致，或换过数据目录没搬 `uploads/`。

```bash
ls -l data/uploads/$(date +%Y/%m)/          # 文件在不在
curl -s -o /dev/null -w '%{http_code}\n' localhost:3100/uploads/2026/12/xxxx.png
```

`/uploads/**` 由应用自己读 `DATA_DIR/uploads`，**不经过 Nginx 静态目录**。用反代的话别把 `/uploads/` 单独指到一个空目录。

## mermaid 不出图，只看到一段源码

- 源码态 = 客户端脚本没跑。先**强刷**（部署后旧 chunk 名已失效）；仍不行就查反代是否缓存了 HTML、或有没有 CSP 拦 `/_next/static/*`。
- 红字「图表语法有误」= 只有那一块语法错，按提示的行列号改；标签里有括号就整体加引号：`A["带 (括号) 的标签"]`。
- 控制台无报错、`div.mermaid` 里也没有 svg：JS 整体没执行（无 JS 环境、CSP、代理剥了 script）。

## 本该 404 的文章返回 200

**原因**：`notFound()` 落在 `loading.tsx` 边界的流式响应里，状态码已经先发 200 了。本项目因此**删掉了** `(site)/loading.tsx`。

**处置**：确认这个文件没有被重新加回来；如果需要骨架屏，得改用别的方案（例如路由级 `error`/`not-found` 边界配合）。

## 写文章报 `SQLITE_BUSY: database is locked`

**原因**：并发写或 WAL 文件异常。建连接时先 `busy_timeout=5000` 再切 `journal_mode=WAL`，顺序反了会直接锁死。

```bash
ls -lh data/blog.db*                                            # -wal 体积是否异常
sqlite3 data/blog.db "PRAGMA wal_checkpoint(TRUNCATE);"          # 别直接删 -wal
lsof data/blog.db | wc -l                                       # 是不是跑了两份服务（dev 与 launchd 同时开）
```

常见触发是「`npm run dev` 和 launchd 的服务同时占着库」，留一个。

## 上传图片提示 413 / 415

- 413：单张超过 **5MB**，先压缩。
- 415：类型不在 `png / jpeg / webp / gif` 里。改扩展名没用——服务端按 MIME 判断。

## 搜索搜不到刚发的文章

- 只搜**已发布**的（草稿不参与），且匹配标题、摘要、正文，最多返回 **30 条**。
- 关键词区分大小写？不区分（`LIKE` 匹配），但中文按整串匹配，一次只给一个关键词。

## 改了站点名，页面没变

- 站点配置保存后是**立即生效**的（每次请求都读库）；没变多半是浏览器缓存或你改的是另一台机器上的实例。
- 关于页/首页/页脚都读同一份配置；如果只有某处没变，检查那一处是否还硬编码了文案（`grep -rn "自建的写作空间" app components`）。

## 端口 3100 被占用

```bash
lsof -ti tcp:3100 | xargs kill -9      # 先确认那是本项目的旧进程
bash docs/pipeline/06-ops/scripts/service.sh restart
```

反复出现说明 launchd 装过又手动 `next start` 了一份，`service.sh uninstall` 之后二选一。

## 磁盘满了 / 备份太占地方

```bash
df -h .; du -sh backups data/uploads
ls -1d backups/*/ | head -n -5 | xargs rm -rf    # 保留最近 5 份
KEEP=7 bash docs/pipeline/06-ops/scripts/backup.sh
```

数据库写满时先清备份与旧日志，**不要**删 `blog.db-wal`。

## 忘记改过哪些东西 / 想回滚

代码已纳入 git（`main` 跟踪 `origin/main`）：

```bash
git log --oneline -10                 # 最近改了什么
git diff HEAD~1 --stat                # 上一次改动的文件清单
git revert <sha>                      # 撤销某次提交（保留历史）
git reset --hard origin/main          # 本地乱改之后直接对齐远端
```

数据（`data/`、`.env`）**不在** git 里，回滚代码不会回滚文章与口令；数据靠 `backup.sh`。逐条改动记录另见 `docs/pipeline/03-code.md` 的「交付后反馈①–④」。

## 数据都在哪，怎么整体搬走

```bash
tar czf blog-backup.tgz data .env        # 数据库、图片、密钥
```

搬到新机器：解压 → `npm install` → `npm run build` → 起服务。`.env` 里的 `SITE_URL`、`DATA_DIR` 按新环境改；`AUTH_SECRET` 保持不变可以让已有会话继续有效。
