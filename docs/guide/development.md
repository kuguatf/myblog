# 开发指南

面向要改这个站的人。先读这一页，再按需翻 `docs/pipeline/03-code.md`（每条验收标准的实现指针）与 `adr/`（为什么这么定）。

## 1. 目录与职责

```
app/
  (site)/          读者侧：首页、归档、详情、标签、搜索、关于（全部 force-dynamic，直读 SQLite）
  admin/           后台：登录、文章列表、编辑器、站点配置
  api/             只有后台与预览走 HTTP：auth / posts / upload / preview / settings / health
  rss.xml/         RSS 路由
  layout.tsx       根布局：metadata 按站点配置生成、首屏主题脚本
components/        site-header / site-footer / editor / settings-form / mermaid-renderer / admin-shell …
lib/
  shared/          markdown.ts（渲染管线）、db.ts（SQLite 单例 + DDL）、env.ts（启动即校验）、http.ts（错误码）、slug.ts、schema.ts
  content/         posts.ts（读者侧查询）、settings.ts（配置读写）、rss.ts
  admin/           repo.ts（写文章）、auth.ts（bcrypt + JWT + 页面守卫）、uploads.ts、post-input.ts（唯一一份入参 schema）
docs/              使用文档（本页所在）+ pipeline/（构建档案，只追加）
tests/             node:test；helpers/server.mjs 会起一个临时 DATA_DIR 的真服务
proxy.ts           /admin 页面级粗筛（Next 16 的 middleware 新名字）
site.config.ts     默认文案与导航、SITE_URL 的兜底
```

依赖方向是单向的：`app → components → lib/content|admin → lib/shared`。反过来引就会绕出环。

## 2. 渲染管线（改样式/加语法先看这段）

`renderMarkdown(md)` 在 `lib/shared/markdown.ts`，详情页与编辑器预览**共用同一个函数**——这是「预览一致」的保证方式。

顺序（顺序本身就是设计）：

```
remark-parse → remark-gfm → remark-rehype → rehype-slug → rehype-sanitize
  → [自定义插件：extractMermaid(tree) → highlight(tree)] → rehype-stringify
```

两条硬规则：

1. **sanitize 必须在最前面收口用户输入**，之后才插入我们自己生成的节点（Shiki 的 `<pre class="shiki">`、mermaid 的 `<div class="mermaid">`）。反过来 sanitize 会把高亮的 class/style 全剥掉（ADR-0003 的必验点）。
2. **mermaid 提取必须抢在 highlight 之前**。`highlight()` 会把不认识的围栏垫成 `shiki-plain` 纯文本，那时 `pre > code.language-mermaid` 已经没了（第二次踩坑记录在 `03-code.md`）。

返回值：`{ html, headings, hasMermaid }`。`headings` 只收 h2/h3 给 TOC，`hasMermaid` 决定详情页是否挂客户端渲染器。

加一门语言：往 `LANGS` 里加名字（Shiki 的全量语言包按需加载，加名字即可）；加一种图：在 `extractMermaid` 之前再加一个提取器，同样产出「容器 + 原文」的结构，客户端组件自然就能画。

## 3. 数据模型

```
posts(id, slug UNIQUE, title, excerpt, content, status∈{draft,published}, reading_minutes,
      hero_image, created_at, updated_at, published_at)
tags(id, name, slug UNIQUE)
post_tags(post_id, tag_id)            -- 多对多，删文章级联
settings(key PRIMARY KEY, value JSON, updated_at)   -- 站点配置、后台口令哈希与会话代次
```

- 建表是**幂等 DDL**（`CREATE TABLE IF NOT EXISTS`），没有 migration 工具：改结构时同时改 `lib/shared/db.ts` 与 `lib/shared/schema.ts`。
- `published_at` 只在首次发布时写入，之后保存不覆盖（重新上架也不变）。
- 时间是 ISO 字符串；WAL + `busy_timeout=5000`，先设 busy_timeout 再切 WAL（顺序错了构建期多 worker 会 `SQLITE_BUSY`）。

## 4. 接口一览

全部在 `docs/pipeline/02-interfaces/rest-api.md`，约定统一：

- 成功 `200/201` 直接返回资源或 `{ items, total, page, pageSize }`；
- 失败 `{ "error": { "code", "message", "field"? } }`，code 见下表；
- 写接口第一行 `await requireAdmin()`；后台页面第一行 `await requireAdminPage()`。

| 接口 | 用途 |
|---|---|
| `POST /api/auth/login` `logout` | 登录（bcrypt + JWT Cookie）/ 登出 |
| `GET /api/health` | `{status, db, uptime}`，探活用 |
| `GET/POST /api/posts`、`GET/PUT/PATCH/DELETE /api/posts/:id` | 文章 CRUD |
| `POST /api/preview` | 编辑器预览，走同一渲染管线 |
| `POST /api/upload` | 图片上传，≤5MB，内容哈希去重 |
| `GET/PUT /api/settings`、`POST /api/settings/password` | 站点配置、改口令 |
| `GET /rss.xml` | RSS 2.0 全文输出 |

错误码：`INVALID_INPUT` 400 / `UNAUTHORIZED` 401 / `NOT_FOUND` 404 / `SLUG_CONFLICT` 409 / `PAYLOAD_TOO_LARGE` 413 / `UNSUPPORTED_MEDIA_TYPE` 415 / 503 degraded。

## 5. 常见改动路径

| 想加什么 | 改哪里 | 别忘了 |
|---|---|---|
| 站点配置多一个字段 | `lib/content/settings.ts` 的 `SiteSettings` + 默认值 → `app/api/settings/route.ts` 的 zod → `components/settings-form.tsx` 加输入框 → 用它的页面读 `getSiteSettings()` | 老库不用迁移（key-JSON，缺字段自动回落默认值） |
| 新增一个读者侧页面 | `app/(site)/<name>/page.tsx`，`export const dynamic = "force-dynamic"`，用 `lib/content/*` 取数 | 加进 `site.config.ts` 的 `nav` 才会出现在导航 |
| 新增一个接口 | `app/api/<name>/route.ts`，首行 `await requireAdmin()`，入参用 zod（`postInputSchema` 是范本） | 同步更新 `02-interfaces/rest-api.md` |
| 改后台视觉 | `app/globals.css` 的 `.cfg* / .admin-main / .side` 区段 | 375px 宽度下要能单列 |
| 改文章卡片/列表 | `app/(site)/page.tsx`、`posts/page.tsx`、`components/*` | 分页固定 10 条/页 |
| 改详情页结构 | `app/(site)/posts/[slug]/page.tsx`（TOC、`.adjacent` 上/下一篇、`.prose`） | 标题锚点依赖 `rehype-slug` 的 id，别手动改 |

## 6. 本地开发与测试

```bash
npm run dev                        # 热更新，端口 3100
npm run build                      # 类型检查 + 构建（提交前必跑）
node --test tests/*.test.mjs       # 33 条，需要先 build：helper 会起真服务
node scripts/ui-flow.mjs           # 11 项浏览器端动线（登录/发文/删除/预览/搜索）
node scripts/screenshots.mjs       # 批量截图到临时目录
```

测试分层（`04-tests.md` 有完整 AC 映射）：

- `tests/api.test.mjs`：接口与页面 HTML 断言，覆盖 US1–US6、US8–US10 与设置/口令；
- `tests/unit.test.mjs`：源码契约（环境变量校验、错误码表、schema 复用等）；
- `tests/smoke.mobile.test.mjs`：375px 下关键页无横向溢出、后台可登录。

写新用例的三条经验：断言「存在的结构」而不是被 React 注释切碎的文本（`第 <!-- -->1<!-- --> 页`）；`createPost` 默认建 published；改了数据库状态（如口令）要在用例末尾还原，否则后面的用例会连锁失败。

## 7. 五个已经踩过的坑（别再踩）

1. **`middleware.ts` 在 Next 16 改名 `proxy.ts`**，旧名字静默不生效。
2. **`(site)/loading.tsx` 会让 `notFound()` 的 404 变成 200**——loading 边界先返回了 200 的骨架。别加骨架屏，除非改掉 404 语义。
3. **`.env` 里的 bcrypt 哈希 `$` 必须转义成 `\$`**，否则登录永远 401（runbook F1）。
4. **`proxy.ts` 跑在边缘运行时，读不了 SQLite**：涉及库状态的判断（改口令后旧会话作废）只能放在 Server Component / Route Handler。
5. **mermaid 的 SVG 根节点自带 `class="mermaid"`**：选择器要写 `div.mermaid`，否则会把画好的 svg 再当源码处理一遍。

## 8. 代码风格

- TypeScript 严格模式；外部输入一律先 zod 再进业务。
- 没有引入状态管理库：后台表单用 `useState` 就够。
- 注释写「为什么」，不写「是什么」；踩过的坑在注释里点明，方便下一个人别再试一遍。
- 提交前：`npm run build` 通过、`node --test tests/*.test.mjs` 全绿、改动的行为至少手动点一遍（含 375px）。
