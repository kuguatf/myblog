# T-02 读者侧五个页面接真实数据

- 目标：首页 / 归档 / 详情 / 标签 / 搜索 全部读库，空态与 404 正确。
- 涉及文件：`app/(site)/page.tsx`、`app/(site)/posts/page.tsx`、`app/(site)/posts/[slug]/page.tsx`、`app/(site)/tags/page.tsx`、`app/(site)/search/page.tsx`、`lib/content/posts.ts`
- 依赖接口：`GET /posts`、`GET /posts/:slug`（内部直调仓储）
- 验收标准：US1-AC1、US1-AC2、US2-AC1、US2-AC2、US2-AC3、US3-AC1、US3-AC2、US3-AC3、US4-AC1、US4-AC2
- 完成判据：curl 各页 200；草稿 slug 404；`/posts?year=2026&month=11` 结果为空。
