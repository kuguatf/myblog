# T-05 文章写接口

- 目标：`POST/PUT/PATCH/DELETE /api/posts[/:id]`，事务内维护 post_tags，publishedAt 只在首次发布写入。
- 涉及文件：`lib/admin/repo.ts`、`app/api/posts/route.ts`、`app/api/posts/[id]/route.ts`、`lib/shared/http.ts`
- 验收标准：US9-AC1、US10-AC1、US10-AC2、US10-AC3
- 完成判据：建/改/切状态/删都能成功；重复 slug 409；非法体 400 `INVALID_INPUT`。
