# 个人博客（myblog）架构 & 接口 & 界面设计

> 版本 v1.0 / 2026-12-20 / 状态：评审中（闸门 3 待确认）

## 1. 系统概述

**背景与目标**：一个自己完全掌控的个人博客，对外是"技术笔记 + 作品集"的杂志式内容站，对内是登录后直接写 Markdown、传图、存草稿/发布的后台。目标不是"做一个博客平台"，而是把"写一篇--发布--读者读到"这条链路做到自己手里，且成本低到一个人愿意长期维护。

**用户与利益相关者**：
- 读者（匿名）：读文章、按标签/年月浏览、搜索、订阅 RSS。
- 站长（唯一管理员）：写稿、编辑、发布、下架、删稿。
- 决策人：站长本人（同时是验收人）。

**范围**：
- 在做：9 个页面（`00-requirements.md` 界面清单 P1–P9）、22 条验收标准、RSS、明暗主题、响应式、草稿/发布流转。
- 不做：多作者与角色权限、评论、阅读统计、i18n、独立搜索引擎、邮件推送、后台可编辑站点设置。

**成功标准**：
1. 22 条验收标准在阶段 5 由自动化测试逐条覆盖并通过。
2. 100 篇文章 + 20 标签种子数据下，`/` 与 `/posts` 服务端 P95 < 300ms。
3. 站长从登录到发布一篇带图的文章，操作步数 ≤ 6 步（登录 → 新建 → 填标题 → 写正文 → 上传图 → 发布）。
4. 备份与恢复各一条命令可完成。

## 2. 架构约束与原则

| 约束 | 来源 | 对架构的影响 |
|---|---|---|
| 单人维护，无 CI，无 `gh` CLI | `state.md` 环境探测、ADR-0006 | 不设计多环境流水线与 PR 门禁；校验靠 `verify.sh --run` 与本地 npm scripts |
| 单机 macOS 运行，数据必须可"拷一个文件"备份 | 需求非功能需求、ADR-0002/0006 | 存储定 SQLite 单文件；可变数据全部集中在 `data/`；不引外部中间件 |
| 首版功能全集但只有一个管理员 | 需求问答第 3 题、已定假设 1 | 权限模型只需二元（匿名/管理员），不做 RBAC |
| 持续可维护 > 峰值性能 | 需求规模（100 篇量级） | 不引缓存中间件、不引消息队列；用进程内 LRU 与 SQLite 索引解决 |
| 界面是确认成本最低的一环 | CONTRACTS 底线 3 | 阶段 3 出 9 页可点 HTML，阶段 4a 先交静态骨架再过闸门 4 |

**架构原则**（按优先级）：
1. **一条渲染管线**：Markdown→HTML 只存在一个函数，预览、详情、RSS 描述全部调它（ADR-0003）。
2. **信任边界只有一处**：所有 HTML 输出在 `rehype-sanitize` 收口，页面层不再"相信"上游。
3. **模块化单体**：单进程部署，但代码按 `content / admin / theme / shared` 切模块，模块间只经公开函数调用，不跨模块直接读对方的表。
4. **可变数据只有一个根**：运行期写操作只能落 `data/`，代码与配置只读。
5. **YAGNI 优先**：能用一个 SQL 查询解决的，不建缓存层；能用 `LIKE` 解决的，不引搜索引擎。

## 3. 总体架构

**架构风格：模块化单体（Modular Monolith）**，Next.js App Router 单进程承载页面渲染、Route Handlers 与后台，SQLite 嵌入式数据库，文件系统存图片。

选择理由：需求规模（单人、100 篇量级）与"备份即拷文件"的硬约束都指向单进程 + 嵌入式存储；但把"内容域"和"管理域"在代码层切开，使将来若要分离读者站与后台（例如静态化读者站）时，切点在模块边界而不是在文件堆里。

放弃的方案：
- **微服务/两个服务拆分**：读者站与后台各自的部署、日志、错误处理，对单人维护是净负担。
- **经典分层单体（controller/service/repository 三层切）**：业务一多，同一功能会散落在三层里；本项目的边界是业务域（内容 vs 管理），不是技术层。

### 系统上下文图（C4 Context）

```mermaid
flowchart LR
    R["读者（匿名浏览器）"] -->|"HTTPS 读页面 / RSS"| SYS["myblog 博客系统"]
    A["站长（唯一管理员）"] -->|"登录后读写"| SYS
    SYS -->|"读 / 写"| DB[("SQLite 单文件<br/>data/blog.db")]
    SYS -->|"读写图片文件"| FS[("本地目录<br/>data/uploads")]
    R -.->|"RSS 阅读器订阅"| RSS["/rss.xml"]
    SYS --- RSS
```

### 容器图（C4 Container）

```mermaid
flowchart TB
    subgraph PROC["单进程：Node 22 + next start :3000"]
        direction TB
        MW["middleware.ts<br/>会话粗筛（只看签名与过期）"]
        subgraph CONTENT["内容域 content/（读者侧）"]
            PAGES["RSC 页面<br/>/ /posts /posts/[slug] /tags /search /about"]
            ROUTE_RSS["Route Handler<br/>GET /rss.xml"]
        end
        subgraph ADMIN["管理域 admin/（后台侧）"]
            APAGES["后台页面<br/>/admin /admin/login /admin/posts/[id]"]
            AAPI["Route Handlers<br/>/api/auth/* /api/posts/* /api/upload /api/preview"]
        end
        subgraph SHARED["共享内核 shared/"]
            MD["markdown.ts<br/>统一渲染管线"]
            DBLAYER["db/ 连接 + schema + 查询"]
            AUTH["auth.ts<br/>requireAdmin()"]
            LOG["logger.ts<br/>pino"]
        end
    end
    SQLITE[("data/blog.db<br/>WAL")]
    UPLOADS[("data/uploads/yyyy/mm/")]
    LOGS[("data/logs/app.log")]

    MW --> PAGES
    MW --> APAGES
    PAGES --> MD
    PAGES --> DBLAYER
    AAPI --> AUTH
    AAPI --> MD
    AAPI --> DBLAYER
    ROUTE_RSS --> DBLAYER
    DBLAYER --> SQLITE
    AAPI --> UPLOADS
    SHARED --> LOGS
```

## 4. 领域与模块设计

**限界上下文（两个）**

1. **内容域（content）**：文章的生命周期从"草稿"到"发布"，以及读者侧的检索与呈现。聚合根是 **Post**；Tag 是 Post 上的值对象集合（通过连接表实现多对多，但业务上不独立于 Post 存在）。
2. **管理域（admin）**：谁可以改内容。聚合根其实是"会话"（Session），只负责鉴权与"我是谁"，**不持有文章的业务规则**——它调用内容域的公开函数，而不是自己写 SQL。

**核心领域模型**

| 名词 | 类型 | 关键规则 |
|---|---|---|
| Post | 聚合根 | slug 全局唯一；`publishedAt` 首次发布时写入且不再覆盖；`status ∈ {draft, published}`；正文为 Markdown 原文 |
| Tag | 值对象（持久化于独立表） | 名称唯一且大小写不敏感；标签只由文章的标签集合反向维护 |
| SiteConfig | 只读配置 | 站点标题、副标题、作者、社交链接、友链；来自 `site.config.ts`，不入库 |
| Session | 边界对象 | 由签名 Cookie 表达，无数据库表；只携带 `sub` 与 `exp` |

**模块划分与依赖方向**（严格单向，禁止反向 import）

```
app/                     # 路由与页面装配（只做取数与渲染编排）
├─ (site)/               # 读者侧路由组：/ /posts /posts/[slug] /tags /search /about
├─ admin/                # 后台路由组：/admin /admin/login /admin/posts/[id]
├─ api/                  # Route Handlers
└─ rss.xml/              # Route Handler
lib/
├─ content/              # 内容域：posts.ts、tags.ts、search.ts、slug.ts
├─ admin/                # 管理域：auth.ts、session.ts、guard.ts
├─ shared/               # markdown.ts、db/、logger.ts、config.ts、errors.ts
components/              # 纯展示组件（无数据获取，无业务规则）
data/                    # 运行期可变数据（db、uploads、logs、backups）
```

依赖规则：`app → lib/{content,admin} → lib/shared`。`content` 与 `admin` 互不 import；二者需要协作时由 `app` 层编排（例如后台保存文章：`app/api/posts` → `admin/guard.requireAdmin()` → `content/posts.upsert()`）。

**模块间通信**：同进程函数调用，无 IPC、无队列、无事件总线。

## 5. 数据架构

**存储选型**：SQLite（`better-sqlite3` 13.x）+ Drizzle ORM（ADR-0002）。理由见 ADR；关键约束是"备份 = 复制一个文件"与"不依赖外部服务"。

**数据模型**

```mermaid
erDiagram
    POSTS ||--o{ POST_TAGS : "has"
    TAGS ||--o{ POST_TAGS : "applied to"
    POSTS {
        integer id PK
        text slug UK
        text title
        text excerpt
        text content
        text status
        integer reading_minutes
        text hero_image
        datetime created_at
        datetime updated_at
        datetime published_at
    }
    TAGS {
        integer id PK
        text name UK
        text slug UK
    }
    POST_TAGS {
        integer post_id FK
        integer tag_id FK
    }
```

- `posts.slug` 唯一索引；`posts.status` + `posts.published_at` 建复合索引以支撑归档与分页。
- `posts.excerpt` 冗余存"正文前 120 字"，避免列表页对每条正文做截断渲染（列表 10 条 × 每篇长文解析是主要性能风险）。
- `reading_minutes` 在保存时按中英文字符数估算并落库，避免列表页重复计算。
- 标签用 `post_tags` 连接表；`tags.name` 与 `tags.slug` 双唯一，名称大小写不敏感（存规范化后的小写名 + 原样显示名两列：`name` 原样、`slug` 规范化）。
- 无 revisions 表（用户选择：不保留修订历史）。

**读写与一致性**：WAL 模式 + `busy_timeout=5000`；所有写操作在一个短事务内完成（`db.transaction()`），涉及文章 + 标签的保存必须在同一事务内，避免"文章已存、标签丢了"。读不显式开事务，依赖 WAL 的快照读。

**一致性策略**：单写者，强一致（SQLite 单文件语义）。渲染结果有进程内 LRU（键 = `sha256(正文)`，上限 200 条），文章更新不需要主动失效——键随正文变化而自然失效。

**数据规模与保留**：目标 100–1000 篇；`data/uploads` 按 `yyyy/mm` 分层，单图 ≤ 5MB；`data/logs/app.log` 按 10MB 轮转保留 5 份（阶段 7 的 logrotate 脚本）；备份保留最近 7 份。

**隐私**：不收集读者任何个人信息，无 cookie（除管理员会话），无第三方统计脚本。

## 6. 界面设计（承载于 02-ui/）

**实现形态：SSR（React Server Components）+ 少量客户端组件**。理由：SEO、RSS、首屏 LCP 要求（需求非功能需求），且数据源是同进程 SQLite，SSR 直读比"前端再发一次请求"少一个往返。客户端组件只有三处：主题切换、后台编辑器的分栏预览、后台删除的确认对话框。

**路由表与页面归属**

| 路由 | 归属模块 | 渲染形态 | 数据来源 |
|---|---|---|---|
| `/` | content | RSC | `posts.listPublished({limit:6})` + `tags.top()` |
| `/posts` | content | RSC（`searchParams` 驱动） | `posts.listPublished({tag, year, month, page})` |
| `/posts/[slug]` | content | RSC + `generateMetadata` | `posts.getPublishedBySlug()` |
| `/tags` | content | RSC | `tags.listWithCounts()` |
| `/search` | content | RSC（`searchParams.q`） | `search.query(q)` |
| `/about` | content | RSC（纯静态） | `config.site` |
| `/admin/login` | admin | RSC + 客户端表单 | `POST /api/auth/login` |
| `/admin` | admin | RSC + 客户端行操作 | `posts.listAll()` |
| `/admin/posts/[id]` | admin | RSC + 客户端编辑器 | `GET/PUT /api/posts/:id`、`POST /api/preview`、`POST /api/upload` |
| `/rss.xml` | content | Route Handler | `posts.listPublished({limit:20})` |

**状态管理**：无全局状态库。读者侧全部服务端取数；后台编辑器用组件内 `useState` 保存表单与预览结果，预览请求防抖 400ms。不做乐观更新——保存/发布以服务端返回为准，失败保留用户输入。

**组件与设计系统**：自建 12 个原子组件（ADR-0005）：`SiteHeader`、`SiteFooter`、`ArticleCard`、`TagChip`、`Pagination`、`EmptyState`、`Skeleton`、`ErrorNotice`、`ThemeToggle`、`AdminShell`、`Prose`、`ConfirmDialog`。设计令牌集中在 `app/styles/tokens.css`，明暗两套变量，`<html data-theme>` 驱动。

**响应式与设备目标**：桌面优先，三档断点 375 / 768 / 1280。1280 双栏（正文 + 目录/侧栏），768 单栏 + 目录折叠进正文顶部，375 单栏、导航收成一行滚动、代码块横向滚动。

**无障碍与国际化**：键盘可达、`:focus-visible` 环 2px、正文对比度 ≥ 4.5:1、图片一律有 `alt`、状态切换用 `aria-pressed`；不做 i18n（中文单语）。

**页面对照表（02-ui 文件 ← 需求编号 → 主要接口 → 四态）**

| 页面 | 00-requirements 编号 | 02-ui 文件 | 主要接口 | 空/加载/错误态是否定义 |
|---|---|---|---|---|
| 首页 | P1 | `02-ui/pages/P1-home.html` | `GET /`（内部 `posts.listPublished`） | 是（空态引导进后台；骨架 300ms；错误条 + 重试） |
| 归档列表 | P2 | `02-ui/pages/P2-posts.html` | `GET /posts?tag=&year=&month=&page=` | 是 |
| 文章详情 | P3 | `02-ui/pages/P3-post-detail.html` | `GET /posts/:slug` | 是（草稿/不存在 → 404 页） |
| 标签总览 | P4 | `02-ui/pages/P4-tags.html` | `GET /tags` | 是 |
| 搜索 | P5 | `02-ui/pages/P5-search.html` | `GET /search?q=` | 是（未输入提示 / 无命中建议） |
| 关于 | P6 | `02-ui/pages/P6-about.html` | `GET /about` | 是（友链空则整块隐藏） |
| 后台登录 | P7 | `02-ui/pages/P7-admin-login.html` | `POST /api/auth/login` | 是（401 红字不跳走） |
| 后台列表 | P8 | `02-ui/pages/P8-admin-posts.html` | `GET /api/posts`、`PATCH /api/posts/:id`、`DELETE /api/posts/:id` | 是 |
| 编辑器 | P9 | `02-ui/pages/P9-admin-editor.html` | `POST /api/posts`、`PUT /api/posts/:id`、`POST /api/preview`、`POST /api/upload` | 是（409 落 slug 字段；上传失败顶部提示） |

9 页与需求清单一一对应，无缺页、无多页。四态逐页写在 `02-ui/states.md`。

## 7. 接口定义

**风格：REST + Zod 入参校验**，全部走 App Router 的 Route Handlers（`app/api/**/route.ts`）。读者侧页面不经过 HTTP API（RSC 直接调 `lib/content`），只有后台与预览走 API——避免自己给自己发网络请求。

**端点总览**

| 方法 | 路径 | 鉴权 | 用途 | 成功 | 失败 |
|---|---|---|---|---|---|
| POST | `/api/auth/login` | 否 | 账号密码换会话 | 200 + `Set-Cookie` | 401 统一文案 |
| POST | `/api/auth/logout` | 是 | 清除会话 | 204 | — |
| GET | `/api/posts` | 是 | 后台列表（含草稿） | 200 `{items,total}` | 401 |
| POST | `/api/posts` | 是 | 新建（草稿或直接发布） | 201 `{id,slug}` | 400 校验 / 401 / 409 slug 冲突 |
| GET | `/api/posts/:id` | 是 | 取单篇（编辑器回填） | 200 | 401 / 404 |
| PUT | `/api/posts/:id` | 是 | 更新（含状态流转） | 200 | 400 / 401 / 404 / 409 |
| DELETE | `/api/posts/:id` | 是 | 删除 | 204 | 401 / 404 |
| POST | `/api/preview` | 是 | Markdown → HTML 预览 | 200 `{html,headings}` | 400 / 401 |
| POST | `/api/upload` | 是 | 图片上传 | 201 `{url,width,height}` | 401 / 413 / 415 |
| GET | `/rss.xml` | 否 | RSS 2.0 | 200 `application/rss+xml` | 500 |

详细报文、错误码与 Zod schema 见 `02-interfaces/rest-api.md`；TypeScript 类型见 `02-interfaces/types.ts`。接口与 §6 对照表的"主要接口"列逐条一致。

**认证授权**：`middleware.ts` 只校验 Cookie 签名与过期（粗筛，命中则放行到页面/接口层）；真正的判定在每个写接口的第一行 `await requireAdmin()`，失败返回 401。两层设计见 ADR-0004。

**外部系统集成**：无。不接第三方登录、不接对象存储、不接统计服务。唯一的"外部依赖"是浏览器与 RSS 阅读器。

## 8. 非功能性设计

| 维度 | 目标 | 手段 |
|---|---|---|
| 性能 | `/` 与 `/posts` P95 < 300ms（100 篇种子） | RSC 直读 SQLite；`excerpt`/`reading_minutes` 预计算；`status+published_at` 复合索引；渲染 LRU 200 条；列表每页 10 条 |
| 首屏 | LCP < 2.5s（本地回环） | 首屏图用固定尺寸 + `priority` 预加载；字体子集自托管 `next/font`；无第三方脚本 |
| 可用性 | 崩溃后重启即恢复，SLA 不承诺 | launchd `KeepAlive`；SQLite WAL；写操作短事务 |
| 可扩展性 | 支持到 1000 篇不换架构 | 分页 + 索引；若搜索退化再上 SQLite FTS5（ADR-0002 的触发条件） |
| 安全 | 无越权写入、无 Markdown XSS | bcrypt(cost 12) + jose HS256 + httpOnly/SameSite=Lax；`rehype-sanitize` 收口；上传白名单 `png/jpeg/webp/gif` + 5MB；写接口双层守卫 |
| 可观测 | 任一 500 能在日志里定位到路由与堆栈 | pino NDJSON：`{ts,level,method,path,status,ms,err.stack}`；错误日志单列 |
| 备份 | 库与图片同一时刻一致 | `scripts/backup.sh`：先 `sqlite3 .backup` 快照库，再 `rsync` 图片，顺序写死（ADR-0006） |

## 9. 部署与运维

**拓扑**：单进程 `next start -p 3000`（`PORT` 可覆盖），launchd `KeepAlive` 守护；数据全部在 `data/`。开发用 `next dev`，端口 3000。

**环境策略**：只有一个环境（本地生产）。配置来源：`.env.local`（不入库）提供 `ADMIN_USER`、`ADMIN_PASSWORD_HASH`、`AUTH_SECRET`、`DATA_DIR`；站点内容配置在 `site.config.ts`（入库）。

**构建与发布**：`npm ci` → `npm run build` → `launchctl kickstart -k` 重启。无 CI（无 `gh` CLI，ADR-0006）。发布前必须 `verify.sh --stage 5 --run` 全绿。

**配置与密钥管理**：密钥只存在 `.env.local` 与 launchd plist 的环境变量里；`.env.local` 与 `data/` 在 `.gitignore` 内；对话与产物中禁止出现密钥明文（CONTRACTS §11 脱敏）。

**健康检查**：`GET /api/health` 返回 `{status:"ok",db:"ok"}`，200；用于阶段 4a 的 `verify.sh --run`。

## 10. 关键技术决策（ADR 摘要）

| 决策 | 备选 | 结论 | 理由与后果 | ADR |
|---|---|---|---|---|
| 应用框架 | Astro+API / Nuxt / Remix | Next.js 16 App Router | 一套代码覆盖 SSR 页面 + API + 鉴权 + RSS；代价是约定重、不能纯静态托管 | ADR-0001 |
| 数据存储 | Postgres(Docker) / MySQL / 纯文件 | SQLite + Drizzle，WAL | 备份即拷文件；代价是单写者串行、原生模块需重编 | ADR-0002 |
| 内容与渲染 | 存 HTML / MDX / 客户端双管线 | 存 Markdown + unified/Shiki 单管线 | 预览与详情一致性由结构保证；代价是每请求渲染（有 LRU）与 sanitize 白名单要精确 | ADR-0003 |
| 鉴权 | NextAuth / Basic Auth / 无 | bcryptjs + jose Cookie，双层守卫 | 无会话表、重启不掉线；代价是 JWT 无法单条吊销，改密须轮换 `AUTH_SECRET` | ADR-0004 |
| 界面栈 | shadcn / CSS Modules / MUI | Tailwind v4 + 自建 12 组件 | 杂志排版靠一次性布局微调；代价是可访问性要自己写对 | ADR-0005 |
| 部署形态 | Docker / Serverless / PM2 | 单进程 + launchd | 零额外依赖，KeepAlive 即高可用；代价是绑 macOS，库与图需同刻备份 | ADR-0006 |
| 测试策略 | Playwright / 组件测试 / 无 | node:test HTTP 主接缝 + 1 条视口 smoke | 22 条 AC 全是链路级断言；代价是套件慢、依赖本机 Chrome | ADR-0007 |

## 11. 演进路线与风险

**分阶段**：
1. **可用**（阶段 4a/4b）：9 页骨架 → 内容域读写 + 后台鉴权打通，能发一篇带图文章。
2. **可检索**（阶段 4b 尾）：搜索、标签、归档、RSS 全通。
3. **可运维**（阶段 7）：备份/恢复脚本、runbook、日志轮转、launchd plist。
4. **再优化**（不承诺）：搜索升级 FTS5、Docker 化、图片 CDN。

**主要风险与缓解**：

| 风险 | 影响 | 缓解 |
|---|---|---|
| `rehype-sanitize` 剥掉 Shiki 的 class/style | US3-AC1 代码高亮直接失败 | 实现时显式扩白名单并写断言（阶段 5 必测） |
| `better-sqlite3` 无 Node 22 预编译包 | 安装走源码编译，需 Xcode CLT | 同意卡里先说明；失败则降级 `node:sqlite`（Node 22 内置）并记 ADR |
| 库与图片备份不同刻 | "库里有记录、图已丢" | `backup.sh` 顺序写死 + runbook 明确步骤 |
| JWT 无法单条吊销 | 改密后旧会话仍有效 7 天 | runbook 强制"改密即轮换 `AUTH_SECRET`" |
| Tailwind v4 与网络教程不兼容 | 实现期排查成本 | 只以官方 v4 文档为准；令牌集中在 tokens.css |

## 附录：术语表

| 术语 | 含义 |
|---|---|
| 内容域 / content | 负责文章生命周期与读者侧呈现的模块边界 |
| 管理域 / admin | 只负责"谁可以改内容"的模块边界，不持有文章业务规则 |
| 骨架 / skeleton | 阶段 4a 交付的可点静态页面，无业务逻辑，用于闸门 4 确认 |
| 四态 | 空 / 加载 / 错误 / 成功，每页必须逐一定义 |
| 单一渲染管线 | 唯一一处 Markdown→HTML 转换，预览与详情共用 |
| 收口 / sanitize | 所有 HTML 输出的唯一信任边界 |
