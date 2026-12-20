# myblog

个人博客：技术笔记 + 作品集。仓库：<https://github.com/kuguatf/myblog>（public，`main`）。读者侧 SSR 页面，后台登录后直接写 Markdown、传图、存草稿/发布。杂志排版、明暗双主题、全量响应式。

当前状态：**流水线全部阶段完成（可跑、可测、可运维）**。10 个页面读 SQLite 真实数据，后台可登录、发文、存草稿、发布、传图、删文，还能在「站点配置」里改站名/页脚/关于页/口令；RSS、站内搜索、标签筛选、年月归档、mermaid 图表都通了。33 条测试全绿，运维脚本（向导/备份/恢复/探活/launchd）与 runbook 就绪。

## 快速开始

```bash
npm install
bash docs/pipeline/06-ops/scripts/setup.sh   # 向导：设账号口令（自动转义哈希）、生成 AUTH_SECRET、写 .env
npm run build && npm run start                # 生产模式，http://127.0.0.1:3100
open http://127.0.0.1:3100/admin/login
```

首次部署建议直接跑 `setup.sh`：它会替你生成 bcrypt 哈希并把 `$` 转义成 `\$`（不转义就会「登录永远 401」，见 runbook F1），顺手可以装 launchd 服务。之后：

```bash
bash docs/pipeline/06-ops/scripts/healthcheck.sh   # 探活 + 出事时自动取证
bash docs/pipeline/06-ops/scripts/backup.sh        # 热备份数据库与图片
bash docs/pipeline/06-ops/scripts/service.sh restart
```

## 技术栈（一句话版）

Next.js 16 App Router + TypeScript · SQLite（better-sqlite3，WAL）· Tailwind CSS v4 + 自建设计令牌 · unified/Shiki 单一渲染管线 · mermaid 图表由客户端现画 · bcryptjs + jose 单管理员鉴权 · 单进程 `next start` + launchd。

## 先看哪份文档

| 你是… | 去这里 |
|---|---|
| 第一次跑起来 | [`docs/guide/quickstart.md`](docs/guide/quickstart.md) |
| 要写文章（Markdown / 代码块 / mermaid / 图片规则） | [`docs/guide/writing.md`](docs/guide/writing.md) |
| 日常用后台（发文、站点配置、改口令） | [`docs/guide/admin.md`](docs/guide/admin.md) |
| 部署、launchd、备份恢复、升级回滚 | [`docs/guide/deploy.md`](docs/guide/deploy.md) |
| 改代码（管线、数据模型、接口、加功能的路径） | [`docs/guide/development.md`](docs/guide/development.md) |
| 出问题了 | [`docs/faq.md`](docs/faq.md) → [`docs/pipeline/06-ops/runbook.md`](docs/pipeline/06-ops/runbook.md) |
| 版本与修补记录 | [`CHANGELOG.md`](CHANGELOG.md) |

索引：[`docs/README.md`](docs/README.md)（使用文档 vs 构建档案的分界）。

## 文档地图（每个事实只有一个家）

| 想知道什么 | 去哪看 |
|---|---|
| 要做什么、验收标准、9 个页面与四态 | [`docs/pipeline/00-requirements.md`](docs/pipeline/00-requirements.md) |
| 为什么选这套技术、放弃了什么 | [`docs/pipeline/01-selection.md`](docs/pipeline/01-selection.md) |
| 某项取舍的完整推理与重评估条件 | [`docs/pipeline/adr/`](docs/pipeline/adr/) |
| 架构、接口、界面稿 | [`docs/pipeline/02-architecture.md`](docs/pipeline/02-architecture.md)、[`02-interfaces/`](docs/pipeline/02-interfaces/)、[`02-ui/`](docs/pipeline/02-ui/) |
| 代码结构、命令、验收标准实现指针、偏差 | [`docs/pipeline/03-code.md`](docs/pipeline/03-code.md) |
| 测试怎么分层、哪条 AC 由哪个用例守 | [`docs/pipeline/04-tests.md`](docs/pipeline/04-tests.md) |
| 三轴评审结论与降级依据 | [`docs/pipeline/05-review.md`](docs/pipeline/05-review.md) |
| 运维：脚本、危险动作、密钥键名、泄漏处置 | [`docs/pipeline/06-ops/README.md`](docs/pipeline/06-ops/README.md) |
| 出事了怎么办（6 条失败模式 + 回滚） | [`docs/pipeline/06-ops/runbook.md`](docs/pipeline/06-ops/runbook.md) |
| 流水线当前走到哪、闸门、回流、降级 | [`docs/pipeline/state.md`](docs/pipeline/state.md) |
| 文档同步记录 | [`docs/pipeline/07-docs-sync.md`](docs/pipeline/07-docs-sync.md) |

## 常用命令

```bash
npm install                   # 首次
npm run dev                   # 开发（3100，带热更新）
npm run build                 # 生产构建
npm run start                 # 起生产服务（3100，需先 build）
curl -fsS http://127.0.0.1:3100/api/health   # 健康检查：{status,db,uptime}

node scripts/ui-flow.mjs      # 端到端走一遍：登录→写→存草稿→发布→前台→退出
node scripts/screenshots.mjs  # 用系统 Chrome 截 18 张到 docs/pipeline/03-code-shots/4b/
node --test tests/*.test.mjs  # 全部测试（33 条，自己起临时库与临时端口）
```

端口固定 **3100**（避免和常见的 3000 冲突）。明暗主题靠 `localStorage.theme` 记忆，右上角 ◐ 切换。

## 目录

```
app/            路由：(site) 读者侧 / admin 后台 / api 接口 / rss.xml / uploads
components/     头部、页脚、后台壳、编辑器、主题切换、文章操作
lib/shared/     env、schema、db、slug、http、markdown（渲染管线）
lib/content/    读者侧查询（列表/详情/标签/搜索）与 RSS
lib/admin/      鉴权、文章写操作、上传
proxy.ts        /admin 页面级粗筛（Next 16 的 middleware 新约定）
site.config.ts  站点标题、描述、导航、社交、友链
data/           blog.db（首次启动自动建库）与 uploads/
docs/           使用文档：quickstart / writing / admin / deploy / development / faq
docs/pipeline/  构建档案：需求、选型、ADR、架构、界面稿、编码说明、测试、评审、运维、截图、briefs
CHANGELOG.md    版本与交付后修补记录
backups/        备份产物（gitignore）；logs/ 服务与告警日志（gitignore）
scripts/        ui-flow.mjs（端到端）、screenshots.mjs（截图）
```

## 界面一览

| # | 路由 | 截图 |
|---|---|---|
| P1 | `/` 首页 | [`03-code-shots/4b/P1-home.png`](docs/pipeline/03-code-shots/4b/P1-home.png) |
| P2 | `/posts` 归档 | [`P2-posts.png`](docs/pipeline/03-code-shots/4b/P2-posts.png) |
| P3 | `/posts/<slug>` 详情 | [`P3-post-detail.png`](docs/pipeline/03-code-shots/4b/P3-post-detail.png) |
| P4 | `/tags` 标签 | [`P4-tags.png`](docs/pipeline/03-code-shots/4b/P4-tags.png) |
| P5 | `/search` 搜索 | [`P5-search.png`](docs/pipeline/03-code-shots/4b/P5-search.png) |
| P6 | `/about` 关于与友链 | [`P6-about.png`](docs/pipeline/03-code-shots/4b/P6-about.png) |
| P7 | `/admin/login` 登录 | [`P7-admin-login.png`](docs/pipeline/03-code-shots/4b/P7-admin-login.png) |
| P8 | `/admin` 文章列表 | [`P8-admin-posts.png`](docs/pipeline/03-code-shots/4b/P8-admin-posts.png) |
| P9 | `/admin/posts/new`、`/admin/posts/<id>` 编辑器 | [`P9-admin-editor.png`](docs/pipeline/03-code-shots/4b/P9-admin-editor.png) |
| P10 | `/admin/settings` 站点配置（交付后新增） | [`settings-admin.png`](docs/pipeline/03-code-shots/4b/settings-admin.png) |

375px 版本见同目录 `*-375.png`；4a 骨架期的一整套截图留在 `docs/pipeline/03-code-shots/`（文件名不带 `4b/`）。
