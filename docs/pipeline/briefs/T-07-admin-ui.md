# T-07 后台界面接真数据

- 目标：后台列表（状态 tab + 计数）、编辑器（防抖预览、存草稿、发布、题图上传 + 插入正文）、删除二次确认。
- 涉及文件：`app/admin/page.tsx`、`app/admin/posts/new/page.tsx`、`app/admin/posts/[id]/page.tsx`、`components/editor.tsx`、`components/post-actions.tsx`、`components/admin-shell.tsx`
- 验收标准：US8-AC3、US9-AC1、US9-AC2、US9-AC3、US10-AC1、US10-AC2
- 完成判据：`node scripts/ui-flow.mjs` 11 项全 PASS。
