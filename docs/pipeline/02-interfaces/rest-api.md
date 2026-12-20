# 接口定义：REST Route Handlers

> 版本 v1.0 / 2026-12-20 / 对应 `02-architecture.md` §7。所有端点位于 `app/api/`，除 `/api/health` 与 `/api/auth/login` 外均需管理员会话。

## 通用约定

- 请求/响应用 `application/json; charset=utf-8`（上传除外）。
- 时间一律 ISO 8601 带时区（`2026-12-20T21:30:00+08:00`），服务端存 UTC。
- 错误统一结构：`{ "error": { "code": "<MACHINE_CODE>", "message": "<中文可读>" , "field?": "<字段名>" } }`。
- 校验用 Zod；校验失败统一 400 + `code: "INVALID_INPUT"` + `field`。
- 所有写接口第一行调用 `await requireAdmin()`，失败 401 `code: "UNAUTHORIZED"`。
- 响应头一律带 `Cache-Control: no-store`（后台接口）。

## 错误码表

| HTTP | code | 含义 |
|---|---|---|
| 400 | `INVALID_INPUT` | 入参未通过 Zod 校验，`field` 指出字段 |
| 401 | `UNAUTHORIZED` | 未登录或会话过期 |
| 404 | `NOT_FOUND` | 资源不存在 |
| 409 | `SLUG_CONFLICT` | slug 已存在 |
| 413 | `PAYLOAD_TOO_LARGE` | 上传超过 5MB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | 上传类型不在白名单 |
| 500 | `INTERNAL` | 未预期错误，日志含堆栈 |

---

## POST /api/auth/login

**请求**

```json
{ "username": "fang", "password": "••••••••" }
```

Zod：`username` 1–64 字符；`password` 1–200 字符。

**成功 200**

```
Set-Cookie: session=<JWT>; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800
```

```json
{ "ok": true }
```

**失败 401**：`{"error":{"code":"UNAUTHORIZED","message":"账号或密码不正确"}}`，无字段差异、固定 300ms 延迟。

## POST /api/auth/logout

鉴权：是。成功 204，`Set-Cookie: session=; Max-Age=0`。

## GET /api/settings

需登录。返回三块配置合并后的结果（库里没写的字段回落到 `site.config.ts` 的默认值）。

**成功 200**

```json
{ "settings": {
  "title": "fang·notes", "tagline": "…", "description": "…",
  "authorName": "fang", "authorBio": "…", "email": "fang@example.com", "github": "https://github.com/fang",
  "footerBlurb": "…", "footerNote": "…",
  "aboutHeading": "写代码，也写\n为什么这么写", "aboutText": "…\n\n…",
  "friends": [{ "name": "…", "desc": "…", "url": "https://…" }]
} }
```

## PUT /api/settings

需登录。**局部更新**：只传要改的字段，没传的保持原值；`friends` 是整份替换。

**请求**（所有字段可选）

```json
{ "title": "新站名", "friends": [{ "name": "友链", "desc": "一句话", "url": "https://example.com" }] }
```

Zod：`title` 1–40；`tagline` ≤80；`description` ≤300；`authorName` 1–40；`authorBio` ≤300；`email` 邮箱或空串；`github` URL 或空串；`footerBlurb` ≤300；`footerNote` ≤160；`aboutHeading` ≤80（`\n` 换行）；`aboutText` ≤4000（空行分段）；`friends` ≤40 项，`name` 1–40、`desc` ≤160、`url` 必须合法 URL。

**成功 200**：`{"settings": {…合并后的全量…}}`（前端用它回填表单）
**失败 400**：`INVALID_INPUT`，`field` 指出哪个字段，例如 `friends.0.url`。

## POST /api/settings/password

需登录。改后台口令，成功后**当场换发新 Cookie**，其余设备上的旧 Cookie 全部作废（`settings.auth.sessionEpoch` +1）。

**请求**

```json
{ "currentPassword": "旧口令", "newPassword": "新口令至少 8 位" }
```

Zod：`currentPassword` 1–200；`newPassword` 8–72（bcrypt 只认前 72 字节）。

**成功 200**：`{"ok": true}` + `Set-Cookie: session=<新 JWT>`
**失败 401**：`{"error":{"code":"UNAUTHORIZED","message":"当前口令不正确","field":"currentPassword"}}`
**失败 400**：新口令过短 / 与当前口令相同（`field: "newPassword"`）。

## GET /api/health

无鉴权。成功 200：

```json
{ "status": "ok", "db": "ok", "uptime": 1234 }
```

数据库不可用返回 503 `{"status":"degraded","db":"error"}`。

## GET /api/posts

鉴权：是。Query：`status?`（`draft|published`，缺省全部）、`page?`（默认 1）、`pageSize?`（默认 20，上限 100）。

**200**

```json
{
  "items": [
    { "id": 12, "slug": "sqlite-wal", "title": "用 WAL 把读延迟压到 3ms",
      "status": "published", "tags": ["sqlite","性能"],
      "publishedAt": "2026-12-18T10:00:00+08:00",
      "updatedAt": "2026-12-19T09:12:00+08:00" }
  ],
  "total": 37, "page": 1, "pageSize": 20
}
```

## POST /api/posts

鉴权：是。**请求**

```json
{
  "title": "用 WAL 把读延迟压到 3ms",
  "slug": "",
  "content": "## 背景\n\n……",
  "tags": ["sqlite", "性能"],
  "status": "draft",
  "heroImage": "/uploads/2026/12/ab12cd.jpg"
}
```

Zod：`title` 1–200；`slug` 可空（空则由 `slugify(title)` 生成并唯一化）；`content` ≤ 200000 字符；`tags` 每项 1–32 字符、最多 10 个、自动去重与规范化；`status ∈ {draft,published}`；`heroImage` 可空且必须以 `/uploads/` 开头。

**201**

```json
{ "id": 13, "slug": "yong-wal-ba-du-yan-chi-ya-dao-3ms", "status": "draft" }
```

**错误**：400 `INVALID_INPUT`；409 `SLUG_CONFLICT`（`field: "slug"`）。

**状态流转规则**：`status` 从 `draft` → `published` 时若 `publishedAt` 为空则写入当前时间；已是 `published` 的再次保存**不覆盖** `publishedAt`（US10-AC1）。

## GET /api/posts/:id

鉴权：是。`id` 必须为正整数，否则 400。**200** 返回完整文章（含 `content` 原文、`tags`、`publishedAt`、`createdAt`、`updatedAt`）。不存在 404。

## PUT /api/posts/:id

鉴权：是。请求体同 POST（`slug` 非空则按给定值，冲突 409）。**200** 返回 `{ "id", "slug", "status", "updatedAt" }`。不存在 404。

## DELETE /api/posts/:id

鉴权：是。**204**。不存在 404。删除文章同时删除其 `post_tags` 关联（同事务），不删标签本身（标签在其他文章仍可能被引用）。

## PATCH /api/posts/:id

鉴权：是。请求体 `{ "status": "draft" | "published" }`，只切状态、不动正文（列表页「转草稿 / 发布」用）。**200** 返回 `{ "id", "slug", "status", "updatedAt" }`。不存在 404；`status` 非法 400。

状态流转规则与 `PUT` 相同：首次进入 `published` 才写 `publishedAt`。

## POST /api/preview

鉴权：是。**请求** `{ "content": "## 标题\n\n```ts\nconst a=1\n```" }`。

**200**

```json
{ "html": "<h2 id=\"标题\">标题</h2>…", "headings": [{ "depth": 2, "text": "标题", "id": "标题" }] }
```

调用与详情页**同一个** `renderMarkdown()`（ADR-0003）。`content` 上限 200000 字符。

## POST /api/upload

鉴权：是。`multipart/form-data`，字段名 `file`。

- 白名单 MIME：`image/png`、`image/jpeg`、`image/webp`、`image/gif`；不超过 5MB。
- 存储路径：`data/uploads/<yyyy>/<mm>/<sha256前16位>.<ext>`，文件名由内容哈希决定（同图重复上传自动去重）。

**201**

```json
{ "url": "/uploads/2026/12/a1b2c3d4e5f60718.png", "width": 1600, "height": 900, "bytes": 284512 }
```

**错误**：413 `PAYLOAD_TOO_LARGE`；415 `UNSUPPORTED_MEDIA_TYPE`。

**图片读取**：`/uploads/**` 由 Route Handler `app/uploads/[...path]/route.ts` 提供，带 `Cache-Control: public, max-age=31536000, immutable`，并做路径穿越校验（拒绝 `..` 与绝对路径）。

## GET /rss.xml

无鉴权。`Content-Type: application/rss+xml; charset=utf-8`。RSS 2.0，`channel` 含 `title`/`link`/`description`/`language: zh-CN`；`item` 最多 20 条已发布文章，每条含 `title`、`link`（绝对 URL）、`guid`（slug）、`pubDate`（RFC 822）、`description`（`excerpt` 的纯文本，非 HTML 片段）、`category`（标签）。草稿绝不出现在 feed 中。
