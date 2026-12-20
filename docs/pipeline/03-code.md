# 03 编码 —— 阶段 4a 界面骨架 + 阶段 4b 接真实业务

> 阶段 4a（本文前半）目标：**结构真实、数据假的界面骨架**。阶段 4b（见 `## 4b · 接真实业务`）把假数据换成 SQLite + 鉴权 + Markdown 管线。两段的产物是同一份代码，4b 结束时 `lib/fixtures/`、`components/state-bar.tsx` 已删除。

## 技术栈（与 01-selection.md 一致）

| 层 | 选择 | 版本 |
|---|---|---|
| 运行时 | Node.js | 22.23.2 |
| 框架 | Next.js App Router | 16.5.3 |
| UI | React | 19.3.1 |
| 样式 | Tailwind CSS v4（CSS-first，`@theme`）+ 自建语义类 | 4.3.5 |
| 语言 | TypeScript（strict） | 5.9 |

4a 不引入数据库、鉴权、Markdown 管线；`better-sqlite3` 等依赖留到 4b 再装。

## 命令

- 启动命令：npm run start（需先 npm run build）
- 健康检查：curl -fsS --max-time 5 -o /dev/null -w '%{http_code}' http://127.0.0.1:3100/api/health
- 构建命令：npm run build
- 测试命令：node --test tests/

- 分支：pipeline/blog-v1（本机不是 git 仓库，按 `CONTRACTS.md §9` 降级为目录副本 + briefs 记录改动；未提交任何 commit）

说明：

- 4a 时启动命令是 `npm run start:skel`（`next build && next start -p 3100`）；4b 起改为先 `npm run build` 再 `npm run start`，两条都留在 `package.json`。
- 校验时按需放大等待：`VERIFY_WAIT=90 ./scripts/verify.sh --stage 4a --dir docs/pipeline --run`（在项目根执行，脚本以当前目录为工作目录）。
- 开发期用 `npm run dev`（同样是 3100 端口），不要和 `start` 同时跑，端口会冲突。

## 目录结构（4a 实际落地）

```
app/
  layout.tsx                    # 根布局：html/body、主题脚本、骨架状态条
  globals.css                   # 设计令牌 + 全部语义类（明暗两套变量）
  (site)/
    layout.tsx                  # 读者侧外壳：站点头部 + 页脚
    page.tsx                    # P1  /
    posts/page.tsx              # P2  /posts
    posts/[slug]/page.tsx       # P3  /posts/<slug>
    tags/page.tsx               # P4  /tags
    search/page.tsx             # P5  /search
    about/page.tsx              # P6  /about
  admin/
    layout.tsx                  # 后台不套站点外壳
    login/page.tsx              # P7  /admin/login
    page.tsx                    # P8  /admin
    posts/new/page.tsx          # P9  /admin/posts/new
    posts/[id]/page.tsx         # P9  /admin/posts/<id>
  api/health/route.ts           # GET /api/health
components/
  site-header.tsx  site-footer.tsx
  state-bar.tsx                 # 骨架期四态/主题切换条（4b 删除）
  admin-shell.tsx               # 后台侧栏 + 内容壳
  editor.tsx                    # 编辑器分栏壳（新建/编辑共用）
lib/
  fixtures/content.ts           # 假数据（TODO: 4b 删除）
  shared/state.ts               # ?state= 四态解析
```

依赖方向遵守 ADR/架构文档：`app → lib/shared`，4a 尚未出现 `lib/content`、`lib/admin`。`components/` 只依赖 `lib/` 的类型与假数据，不反向被 `lib` 引用。

## 页面清单

| # | 路由 | 文件 | 四态（`?state=`） | 与界面稿的偏差 |
|---|---|---|---|---|
| P1 | `/` | `app/(site)/page.tsx` | ok / empty / loading / error 全实现 | 无 |
| P2 | `/posts` | `app/(site)/posts/page.tsx` | 全实现 | 分页为静态链接（`?page=2` 暂未生效），筛选按钮只切视觉态 |
| P3 | `/posts/<slug>` | `app/(site)/posts/[slug]/page.tsx` | 全实现；未知 slug 渲染 404 版式 | 正文为手写 JSX（尚无 Markdown 管线），只对 `sqlite-wal` 完整还原 |
| P4 | `/tags` | `app/(site)/tags/page.tsx` | 全实现 | 标签计数取假数据，点标签进 `/posts?tag=`（未做筛选联动） |
| P5 | `/search` | `app/(site)/search/page.tsx` | 全实现 | 结果固定 3 条，关键词高亮只对 wal/WAL 生效 |
| P6 | `/about` | `app/(site)/about/page.tsx` | ok / loading / empty / error 全实现（仅友链区块切态） | 无 |
| P7 | `/admin/login` | `app/admin/login/page.tsx` | ok / loading / error（表单始终可见） | 表单 `action="/api/admin/login"` 尚无接口，提交会 404 |
| P8 | `/admin` | `app/admin/page.tsx` | 全实现 | 状态切换、删除按钮均为无行为按钮 |
| P9 | `/admin/posts/new`、`/admin/posts/<id>` | 二者共用 `components/editor.tsx` | ok / loading / error（预览区切态） | 预览为静态 JSX；保存/发布/上传题图无行为 |

## 四态与主题的实现方式

- 四态由 URL 查询参数 `?state=ok|empty|loading|error` 驱动，页面根元素写 `data-state`，CSS 里 `.only-*` 按 `[data-state]` 显隐。非法值回落 `ok`（`lib/shared/state.ts`）。
- 明暗主题：`<html data-theme>`，`localStorage.theme` 记忆；首屏用一段内联脚本在 hydration 前设值，避免闪白。默认跟随系统。
- 状态条（顶部深色条）用于在浏览器里逐页戳四态，`TODO: 4b` 连同 `?state=` 一起删除。

## 已知未实现（4b 待办）

1. 数据库与仓储层（`lib/content`、`lib/admin`），当前全部指向 `lib/fixtures/content.ts`。
2. `POST /api/admin/login` 等 11 个接口；`middleware.ts` 粗筛 + `requireAdmin()`。
3. Markdown 管线（unified + Shiki + rehype-sanitize）与 `/api/preview`。
4. 分页、标签筛选、搜索的真实查询。
5. `/rss.xml` 路由。
6. `/api/health` 的 `db` 字段现在返回 `not-initialized`，4b 改为真实探活。
7. `.env.example` 与 `site.config.ts`（站点标题、友链、导航配置仍散在假数据与组件里）。

## 验证记录（4a）

- `npm install`：52 个包，无 peer 冲突。
- `npm run build`：编译 + TypeScript 通过，产出 11 个路由（9 页 + `/api/health` + `/_not-found`）。
- `next start -p 3100` 后逐条探测：`/`、`/posts`、`/posts/sqlite-wal`、`/tags`、`/search`、`/about`、`/admin/login`、`/admin`、`/admin/posts/new` 全部 200；`/api/health` 返回 `{"status":"ok","db":"not-initialized","uptime":N,"stage":"4a"}`。
- `VERIFY_WAIT=120 verify.sh --stage 4a --dir docs/pipeline --run`：PASS 6 / FAIL 0。
- 截图：`node scripts/screenshots.mjs`（puppeteer-core 驱动系统 Chrome），产出 15 张到 `docs/pipeline/03-code-shots/`，含 1280×900 九页、暗色首页、空/错误态各一、375px 三页。

自检中修掉的缺陷（均已复测）：

1. 后台表格"标签"列用了 `.tags` 类，被 P4 的标签网格样式污染成一整块底色 —— 改类名为 `.celltags`。
2. Tailwind preflight 把 `ul/ol` 的 `list-style` 清零，正文列表丢符号 —— 在 `.prose` 里显式还原 `disc/decimal`。
3. 375px 下 `.hero .inner` 用了 `padding` 简写，覆盖掉 `.wrap` 的左右内边距；正文与后台表格在网格 `1fr` 下按内容最小宽撑破视口 —— 改 `padding-top/bottom`、媒体查询用 `minmax(0,1fr)`、表格套 `.table-wrap{overflow-x:auto}`、移动端侧栏改为横向导航条。

已知非阻塞项：

- `next build` 自动改写 `tsconfig.json`（`jsx: react-jsx`、`include` 增加 `.next/dev/types/**/*.ts`）。这是 Next 16 的强制项，保留。
- 头部 `position: sticky; top: 33px` 假定顶部演示状态条高 33px；≤600px 时状态条改为 `position: static` 避免遮挡。4b 删除状态条后这条依赖一并消失。
- 4a 额外装了 `puppeteer-core@26`（devDependency）：截图用，也是 ADR-0007 里 375px smoke 的驱动。

## 版本控制

当前目录尚未 `git init`。按 `CONTRACTS.md §9`，4b 若仍无 git，则以目录副本 + briefs 记录降级，并在 `state.md` 登记；分支名计划为 `pipeline/blog-v1`。

---

# 4b · 接真实业务

闸门 4 通过后执行。目标：把 4a 的假数据换成真实 SQLite 库、鉴权、Markdown 管线与 11 个接口，前 8 个读者页 + 3 个后台页全部走真数据。

## 目录结构（4b 落地）

```
lib/
  shared/
    env.ts          # zod 校验 ADMIN_USER / ADMIN_PASSWORD_HASH / AUTH_SECRET / SITE_URL / DATA_DIR
    schema.ts       # drizzle 表定义（唯一事实源，实际查询用 prepared statement）
    db.ts           # better-sqlite3 单例 + WAL/foreign_keys/busy_timeout + 幂等 DDL
    slug.ts         # slugify（保留 CJK）+ uniqueSlug(-2/-3)
    http.ts         # 错误码→HTTP 映射：fail/okJson/zodFail/serverError/noStore
    markdown.ts     # unified 管线 + 目录提取 + 摘要 + 阅读时长
  content/
    posts.ts        # listPublished / getPublishedBySlug / listTags / searchPosts / listForAdmin / countByStatus / getById
    rss.ts          # RSS 2.0 + RFC822 + XML 转义
  admin/
    auth.ts         # bcrypt 校验（恒定时间）+ jose HS256 Cookie 7d + requireAdmin()
    repo.ts         # createPost / updatePost / setStatus / deletePost（事务内维护 post_tags）
    uploads.ts      # 白名单 png/jpeg/webp/gif、5MB、sha256 去重、路径穿越防护
proxy.ts            # Next 16 的 middleware 新约定：/admin/** 粗筛（原 middleware.ts）
site.config.ts       # 站点标题/描述/导航/社交/友链
app/api/**          # 11 个接口（见 02-interfaces/rest-api.md）
app/uploads/[...path]/route.ts  # 上传文件服务（按扩展名给 Content-Type + immutable 缓存）
app/rss.xml/route.ts            # force-dynamic
data/blog.db        # 运行时生成；data/uploads/yyyy/mm/<hash16>.<ext>
```

依赖方向仍是 `app → lib/{content,admin} → lib/shared`；`lib/content` 与 `lib/admin` 互不 import。

## 接口清单（实现位置）

| 方法 | 路径 | 文件 | 关键实现 |
|---|---|---|---|
| GET | `/api/health` | `app/api/health/route.ts:7` | 真探 `SELECT 1`，失败 503 `degraded` |
| POST | `/api/auth/login` | `app/api/auth/login/route.ts:18` | `verifyCredentials` 恒定时间；失败固定延时 + 401 |
| POST | `/api/auth/logout` | `app/api/auth/logout/route.ts` | 204 + 清 Cookie |
| GET/POST | `/api/posts` | `app/api/posts/route.ts:50` | 列表 / 创建；`SlugConflict → 409` |
| GET/PUT/PATCH/DELETE | `/api/posts/:id` | `app/api/posts/[id]/route.ts` | 详情 / 全量更新 / 切状态 / 删除 |
| POST | `/api/preview` | `app/api/preview/route.ts` | 与详情页同一 `renderMarkdown()` |
| POST | `/api/upload` | `app/api/upload/route.ts:18` | 415 非图片、413 超 5MB、sha256 去重 |
| GET | `/uploads/<path>` | `app/uploads/[...path]/route.ts` | 防穿越 + `Cache-Control: immutable` |
| GET | `/rss.xml` | `app/rss.xml/route.ts:7` | 最多 20 条，`application/rss+xml` |

## 验收标准 → 实现指针

| 验收标准 | 实现指针 |
|---|---|
| US1-AC1 | `app/(site)/page.tsx:13`（首页取 6 篇；空态在 `:42`"还没有文章"）；主视觉 `app/(site)/page.tsx:24` |
| US1-AC2 | `app/(site)/page.tsx:13` + `:52` 起的 `.post` 列表（日期 `mmdd()`、摘要 `excerpt`、标签 chip、标题链 `/posts/<slug>`） |
| US2-AC1 | `app/(site)/posts/page.tsx:6`（`PAGE_SIZE = 10`）+ `:107` `groups.map`（年份分组）+ `.pager` 分页 |
| US2-AC2 | `lib/content/posts.ts` `listPublished()` 的 tag 分支（`EXISTS(... tags.name/slug ...)`）；空态 `app/(site)/posts/page.tsx:100` |
| US2-AC3 | `lib/content/posts.ts` `listPublished()` 的 `substr(p.published_at,1,7) = ?` 分支（year + month）；页面入口 `app/(site)/posts/page.tsx:17,20` |
| US3-AC1 | `lib/shared/markdown.ts`（remark→rehype→slug→sanitize→shiki→stringify）；`app/(site)/posts/[slug]/page.tsx:61` 渲染；代码横向滚动 `app/globals.css:260` `.prose pre{overflow-x:auto}` |
| US3-AC2 | `app/(site)/posts/[slug]/page.tsx:23` `notFound()`（草稿/不存在 → HTTP 404，已实测） |
| US3-AC3 | `app/(site)/posts/[slug]/page.tsx:68` 目录（h2/h3）；返回列表 `:30`；正文宽度 `app/globals.css:244` `max-width:760px` |
| US4-AC1 | `app/(site)/search/page.tsx:16` 命中词 `<mark>`；`lib/content/posts.ts` `searchPosts()` 标题/摘要/正文 LIKE |
| US4-AC2 | `app/(site)/search/page.tsx:52`"输入关键词开始搜索"（`q.trim()` 为空直接返回） |
| US5-AC1 | `app/rss.xml/route.ts:7` + `lib/content/rss.ts`（title/link/pubDate/description） |
| US6-AC1 | `app/(site)/about/page.tsx:7` 友链、`:38` 社交区，数据源 `site.config.ts` |
| US7-AC1 | `app/globals.css` 媒体查询（`375px` 段：`minmax(0,1fr)`、表格 `.table-wrap` 横向滚动、侧栏变横条）；`.prose img{max-width:100%}` `app/globals.css:259` |
| US8-AC1 | `proxy.ts:8` 粗筛 matcher `:32`（未登录 `/admin*` → 登录页，实测 307） |
| US8-AC2 | `app/api/auth/login/route.ts:18`；前端 `components/login-form.tsx` 显示"账号或密码不正确" |
| US8-AC3 | `app/admin/page.tsx`（`listForAdmin` 含草稿 + tab 计数） |
| US9-AC1 | `lib/admin/repo.ts` `createPost()`（`uniqueSlug` 冲突追加 `-2/-3`）；`components/editor.tsx` 保存分流 POST/PUT |
| US9-AC2 | `app/api/upload/route.ts:18`（415）+ `components/editor.tsx` 上传后"插入正文"追加 Markdown 图片语法（方括号留空、圆括号填上传返回的 URL） |
| US9-AC3 | `app/api/preview/route.ts` 调 `renderMarkdown()`，与详情页同一函数（ADR-0003） |
| US10-AC1 | `lib/admin/repo.ts:121` `publishedAt = status === "published" ? (current.published_at ?? now) : ...`（首次发布写入、不再覆盖） |
| US10-AC2 | `lib/admin/repo.ts:133` 删除事务；`components/post-actions.tsx` `confirm()` 二次确认 |
| US10-AC3 | `lib/admin/repo.ts:17` `SlugConflict`（"slug 已存在"）→ `app/api/posts/route.ts:50` 409 |

## 与 4a / 界面稿的偏差（4b 新增）

1. **P3 的加载态没了**：`app/(site)/loading.tsx` 会让 App Router 先 flush 外壳，导致 `notFound()` 的 404 状态码被吞成 200（实测：有 loading.tsx → 200，删掉 → 404）。为保证 US3-AC2 的 404 语义，详情页放弃流式骨架；`(site)` 段的 `loading.tsx` 已删除。其余页面的加载态由服务端渲染耗时本身承担（本地 SQLite，通常 < 50ms）。
2. **slug 不做拼音**：`lib/shared/slug.ts` 保留 CJK，中文标题得到中文 slug（URL 里百分号编码）。避免引额外依赖，可读性反而更好。
3. **上传接口不返回 `width/height`**：`02-interfaces/rest-api.md` 里声明了这两个字段，实现只返回 `url/bytes/deduped`（未引 image-size 依赖）。
4. **查询层不用 drizzle 的 query builder**：drizzle 0.45 的 SQLite select 在 join 查询上类型过严（`Omit<SQLiteSelectBase,…>` 缺 `all()`），改为 better-sqlite3 prepared statement；`lib/shared/schema.ts` 仍是表结构唯一事实源。
5. **`middleware.ts` → `proxy.ts`**：Next 16.5 起 `middleware` 文件约定 deprecated，构建会告警；已改名为 `proxy` 并导出 `proxy()`，行为不变。
6. **`.env` 的哈希要转义 `$`**：Next 的 env 加载会做变量展开，`ADMIN_PASSWORD_HASH=$2b$12$…` 会被吃成空串，表现为"密码永远不对"。已写成 `\$2b\$12\$…`，`.env.example` 里也加了注释。
7. **归档页年份控件改为 chip**：4a 的 `<select disabled>` 是死控件，改为 URL 驱动的「全部年份 / 2026」chip，与标签 chip 一致。

## 验证记录（4b）

1. `npm install`：新增 111 包（better-sqlite3 / drizzle / bcryptjs / jose / zod / unified 全家桶 / shiki）。
2. `npm run build`：通过。过程中修掉 5 个真实问题——
   - `hast-util-to-string` 是具名导出，`import toString from` 在 Turbopack 下报 "Export default doesn't exist"；
   - `about` 页 `site.friends.length === 0` 因 `as const` 收窄成字面量 6，被 TS2367 拒绝；
   - drizzle join 查询的 `.all()` 类型不可用（见偏差 4），顺手把 `lib/content/posts.ts`、`lib/admin/repo.ts` 改成 prepared statement；
   - `processor.parse()` 返回 mdast、`run()` 之后才是 hast，原来直接断言成 hast Root 报 TS2345；
   - **`SQLITE_BUSY: database is locked`**：构建期多个 worker 同时打开库，`journal_mode = WAL` 需要排他锁。改为先 `busy_timeout = 5000` 再切 WAL，并对 pragma 失败降级为 warn（WAL 是持久设置）。
3. 接口冒烟（curl + Cookie jar）：健康检查 200；未登录写接口 401；错口令 401；**正确口令一开始也 401**（根因即偏差 6 的 `$` 转义），修正后 200 并拿到 `session`；建草稿/建已发布/列表/详情/PUT/PATCH/404/409/上传 201/上传 415 全部符合契约；`/api/preview` 返回 `<pre class="shiki github-dark">`。
4. 渲染核查：详情页标题 id 与目录锚点一致（sanitize 的 `user-content-` 前缀已关掉）、表格与引用渲染正常、`.prose` 表格补了边框/内边距、列表符号在、代码块横向滚动。
5. `node scripts/ui-flow.mjs`（puppeteer-core 驱动系统 Chrome 走真实界面）：**11 PASS / 0 FAIL**——未登录重定向 → 错口令提示 → 登录 → 编辑器实时预览 → 存草稿（id 拿到）→ 草稿不进前台 → 发布 → 归档出现 → 详情页 shiki 高亮 → 搜索命中 → 退出后后台不可达。
6. `VERIFY_WAIT=120 verify.sh --stage 4b --dir docs/pipeline --run`：PASS 6 / FAIL 0（构建命令由脚本真正执行）。
7. 截图：`node scripts/screenshots.mjs` 产出 18 张到 `docs/pipeline/03-code-shots/4b/`（1280×900 九页 + 补 5 张：标签筛选、草稿 tab、新建页、登录错误态、暗色首页；375px 四张：首页 / 详情 / 后台列表 / 编辑器）。截图脚本会打印横向溢出告警，本轮 0 条。
8. 自检中修掉的界面缺陷：标签网格不满一行时空格子露出容器底色（改为卡片自带 1px 内阴影）、正文表格无样式（补 `.prose table/th/td`）、归档页缺年份分组与年份筛选（已补）。

## 演示数据

库里留了三篇：`sqlite-wal-on-mac`（已发布，含代码/表格/引用/列表）、`terminal-workflow`（已发布）、`草稿：还没写完的排版实验`（draft，用于验证草稿隔离）。首次启动时库为空，可删 `data/blog.db` 重新开始。

## 已知未实现 / 待办

1. 上传图片未取宽高（偏差 3），详情页 `<img>` 没有 `width/height`，首屏可能有轻微 CLS。
2. `.env` 里的管理员口令是 `changeme123`，交付后必须换：`node -e "console.log(require('bcryptjs').hashSync('新密码',12))"` 写回 `.env` 的 `ADMIN_PASSWORD_HASH`（记得转义 `$`）。
3. 无 git 仓库：没有分支、没有提交，按 `CONTRACTS.md §9` 降级。阶段 6 的评审只能对比目录副本，覆盖度下降。
4. `proxy.ts` 只在 `/admin` 页面级粗筛，写接口的第二层是 `requireAdmin()`，两个都依赖 `AUTH_SECRET`，换密钥即全员登出（JWT 无单条吊销，ADR-0004 已记录）。

# 评审轮（阶段 6）修掉的 4 处

1. **上传路径改走 `env()`**：`lib/admin/uploads.ts` 原来直接读 `process.env.DATA_DIR`，绕过了 `lib/shared/env.ts` 的校验与默认值；两处（写盘目录、读取根）都改为 `env().DATA_DIR`。
2. **文章入参 schema 收敛为一份**：新增 `lib/admin/post-input.ts`（`statusEnum` + `postInputSchema`），`POST /api/posts` 与 `PUT /api/posts/:id` 共用，删掉两处各写一遍的字段约束。`GET /api/posts` 的 `listQuery` 留在路由里（只管分页/状态过滤，不属文章入参）。
3. **详情页补「上一篇 / 下一篇」**：`lib/content/posts.ts` 新增 `getAdjacent()`（`published_at` 倒序，同日按 id 兜底），详情页渲染 `.adjacent` 导航（桌面双列、≤700px 单列）。界面稿 P3 成功态要求此项。
4. **登录页补两态行为**：空表单不再发请求，直接提示「请输入账号与密码后再登录」并标 `aria-invalid`；验证失败时清空密码、保留账号、聚焦密码框（界面稿 P7 空态/错误态）。`node scripts/ui-flow.mjs` 11 PASS 覆盖错误口令路径。

配套文档改动：`02-interfaces/rest-api.md` 补 `PATCH /api/posts/:id` 一节（代码早就有，契约漏写）。

复验：`npm run build` 通过；`node --test tests/*.test.mjs` 29 PASS / 0 FAIL；`node scripts/ui-flow.mjs` 11 PASS / 0 FAIL；`docs/pipeline/03-code-shots/4b/P3-adjacent.png`、`P7-admin-login-empty.png` 为新行为截图。

# 闸门 5 反馈修掉的 1 处（用户实测）

**现象**：页面滚动时，吸顶头部上方会漏出一条 33px 的页面内容（用户截图：白色头部条没贴到浏览器顶边，上面露出深色主视觉）。

**根因**：`app/globals.css` 的 `header.site { position: sticky; top: 33px }` 是 4a 为顶部演示状态条（33px 高、`z-index: 60`）让位写的。4b 删掉状态条时，头部与后台侧栏的 `top: 33px` 一并留下来成了"幽灵偏移"。

**修法**：

| 位置 | 改前 | 改后 |
|---|---|---|
| `header.site` | `sticky; top: 33px` | `sticky; top: 0` |
| `aside.side`（后台侧栏） | `top: 33px; height: calc(100vh - 33px)` | `top: 0; height: 100vh` |
| `.shell` | `min-height: calc(100vh - 33px)` | `min-height: 100vh` |
| `.prose h2/h3` 锚点 | `scroll-margin-top: 120px` | `96px`（真实头高 74 + 1 + 正文留白） |
| `.toc` | `sticky; top: 140px` | `sticky; top: 100px` |

**复验**：headless Chrome 在 1280×720 滚到 600px、375×812 滚到 500px，`header.site` 的 `getBoundingClientRect().top` 均为 `0`；浅色/暗色两套主题都截图确认贴顶（`03-code-shots/4b/P1-home-scrolled.png`、`P1-home-375-scrolled.png`）。`node --test tests/*.test.mjs` 29 PASS / 0 FAIL、`node scripts/ui-flow.mjs` 11 PASS / 0 FAIL。

# 交付后反馈③：mermaid 图表支持（用户实测）

**现象**：正文里写 ` ```mermaid ` 围栏，页面上看到的是一段被压成纯文本的代码块，不出图。

**根因**：`lib/shared/markdown.ts` 的 `highlight()` 只认 Shiki 语言白名单，`mermaid` 不在其中，于是走了「未知语言」分支被垫成 `<pre class="shiki shiki-plain">`。渲染管线里从来没有客户端画图这一步。

**改法（4 个文件 + 1 个新组件）**

| 文件 | 改动 |
|---|---|
| `lib/shared/markdown.ts` | 新增 `extractMermaid()`：把 `pre > code.language-mermaid` 换成 `<div class="mermaid" data-src="源码">源码</div>`；`renderMarkdown()` 返回值多一个 `hasMermaid` |
| `components/mermaid-renderer.tsx`（新增） | client 组件，按 `scopeId` 找 `div.mermaid`，动态 `import("mermaid")` 后逐块 `render()`；主题变化时用 `data-src` 还原源码重画；单块语法错只在该块里显示错误信息 |
| `app/(site)/posts/[slug]/page.tsx` | 正文加 `id="post-body"`，`hasMermaid` 为真时才挂 `<MermaidRenderer scopeId="post-body" />` |
| `components/editor.tsx` | 预览容器加 `id="preview-body"`，挂同一个渲染器、`trigger={html}`，预览刷新后重画 |
| `app/globals.css` | `.prose div.mermaid` 的容器样式（边框、居中、超宽横向滚动）、未渲染时的等宽源码态、暗色底、`.mermaid-error` 红字 |

**两个关键决定**

1. **提取必须抢在 `highlight()` 之前**。第一版把 `extractMermaid()` 放在 `processor.run()` 之后，结果 mermaid 围栏已经被 `highlight()` 垫成 `shiki-plain`，`pre > code.language-mermaid` 早就没了——测试直接抓到（页面里是 `<pre class="shiki shiki-plain">graph TD…`）。现在 `extractMermaid()` 放在同一个 rehype 插件的最前面，先摘出去再跑高亮。
2. **客户端画图，服务端只留占位和源码**。mermaid 体积大（含 dagre/cytoscape 等），不进首屏：只有页面上真有 `div.mermaid` 时才动态 import；`data-src` 保留原文，切主题时能原样重画，不是拿渲染后的 svg 去改色。

**踩到的两个坑**

- `mermaid` 13 生成的 `<svg>` 根节点自己带 `class="mermaid mermaid-flowchart"`，选择器写成 `.mermaid` 会把 svg 也当成源码容器，还会套上容器的边框内边距。全部收窄成 `div.mermaid`（渲染器与 CSS 两处）。
- 安装 `npm i mermaid` 顺带把 `zod` 提到 4.6.7，`$ZodIssue.message` 变成可选，`lib/shared/http.ts` 的 `zodFail()` 类型不再匹配（4 处路由编译报错）。签名放宽为 `{ path: PropertyKey[]; message?: string }`，缺省给「字段格式不正确」。

**复验**：`npm run build` 通过；`node --test tests/*.test.mjs` 30 PASS / 0 FAIL（新增 1 条「mermaid 围栏会变成待渲染容器，源码原文保留在 data-src」）；headless Chrome 实测 1280 宽浅色/暗色、375 宽三档，都是 `div.mermaid` 3 个、`svg` 2 张、故意写错的那块单独报错、普通 `ts` 代码块仍是 Shiki、横向溢出 0px；编辑器新建页粘贴 mermaid 后预览区立即出图。截图：`03-code-shots/4b/{P3-mermaid-light,P3-mermaid-dark,P3-mermaid-375,P3-mermaid-error,P9-editor-mermaid}.png`。

# 交付后反馈④：后台站点配置（用户要求）

**要求**：后台增加配置项，覆盖站点信息、关于部分、密码配置等。

**落点**：新增 `/admin/settings` 一页四卡，数据落 SQLite 的 `settings` 表（一行一组 JSON），页面不再硬编码文案。

| 文件 | 改动 |
|---|---|
| `lib/shared/db.ts` | DDL 增 `settings(key, value, updated_at)`，幂等建表，与现有迁移方式一致 |
| `lib/content/settings.ts`（新增） | 默认值从 `site.config.ts` 派生；`getSiteSettings()` 逐字段合并（库里没写就回落默认）、`saveSiteSettings()` 局部写、`getAuthSettings()` / `setAdminPassword()`；JSON 解析失败只告警并回默认，不让全站 500 |
| `lib/admin/auth.ts` | 口令校验改为「库内哈希优先，`.env` 兜底」；JWT 里带 `epoch`；新增 `requireAdminPage()`，把「改过口令后旧 Cookie 作废」落到页面层 |
| `app/api/settings/route.ts`（新增） | `GET` 读全量；`PUT` 局部更新，Zod 校验每个字段（友链必须有合法 URL） |
| `app/api/settings/password/route.ts`（新增） | 校验当前口令 → `bcrypt.hash(…,12)` 入库 → `sessionEpoch+1` → 当场换发新 Cookie |
| `app/admin/settings/page.tsx`（新增） | 服务端读配置并渲染；首行 `await requireAdminPage()` |
| `components/settings-form.tsx`（新增） | `SettingsForm`（三卡：站点信息 / 页脚 / 关于页，友链用「名称 \| 描述 \| 链接」多行文本编辑）+ `PasswordForm` |
| `components/admin-shell.tsx` | 侧栏加「站点配置」，`active` 联合类型改为 `posts \| new \| settings` |
| `app/(site)/page.tsx`、`about/page.tsx`、`components/site-header.tsx`、`site-footer.tsx`、`app/layout.tsx`、`lib/content/rss.ts` | 站名/副标题/描述/作者/页脚/关于页/友链/RSS 全部改读 `getSiteSettings()`；关于页加 `force-dynamic`（否则构建时读库，改完不生效） |
| `app/globals.css` | `.cfgcard / .cfghead / .cfggrid / .cfgfoot` 四组样式，≤760px 单列 |

**三个设计取舍**

1. **表结构用 key-JSON 而不是宽表**：字段以后还会加（社交链接、导航、主题色），宽表每次都要改 DDL；JSON 读不出来就回落默认值，升级零迁移。
2. **口令不存在 `.env` 里改了**：库里存 `settings.auth.passwordHash`，没有就走 `.env`。好处是改口令不用登服务器、不用手动转义 `$`（这正是 F1 的坑）；`.env` 那份自动变成「初始口令 + 救援通道」——忘记口令时删掉库里 `auth` 那行即可退回。
3. **会话代次**：JWT 是无状态的，改口令天然不会踢掉旧会话。把 `sessionEpoch` 写进 token，改口令时 +1，`readSession()` 比对不通过就失效。`proxy.ts` 跑在边缘运行时、读不了 SQLite，所以这一步只能在 Server Component / Route Handler 里做——四个后台页首行都加了 `await requireAdminPage()`。

**复验**：`npm run build` 通过；`node --test tests/*.test.mjs` **33 PASS / 0 FAIL**；headless Chrome 实测 1440 与 375 两档（横向溢出 0），改站名保存后 `/` 的 `<title>`、页头品牌、页脚品牌同步变化，改回后复原；口令两次不一致时表单就地提示；`/admin/settings` 未登录 307 → 登录页。截图：`03-code-shots/4b/{settings-admin,settings-admin-saved,settings-admin-password,settings-admin-pw-error,settings-admin-375,P1-home-renamed,P6-about-from-settings}.png`。
