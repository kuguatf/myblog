# T-06 预览与上传

- 目标：`/api/preview` 与详情页共用同一渲染管线；`/api/upload` 白名单 + 5MB + 去重；`/uploads/[...path]` 静态服务防穿越。
- 涉及文件：`app/api/preview/route.ts`、`app/api/upload/route.ts`、`app/uploads/[...path]/route.ts`、`lib/admin/uploads.ts`、`lib/shared/markdown.ts`
- 验收标准：US9-AC2、US9-AC3
- 完成判据：preview 返回带 `shiki` class 的 HTML；`file=t.txt` 返回 415；上传后 URL 可访问。
- 坑：sanitize 默认给 id 加 `user-content-` 前缀，会让 TOC 锚点对不上 → `clobberPrefix: ""`。
