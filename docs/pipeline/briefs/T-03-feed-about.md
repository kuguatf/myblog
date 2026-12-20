# T-03 RSS 与关于页

- 目标：`/rss.xml` 输出 RSS 2.0（≤20 条）；`/about` 读 `site.config.ts`。
- 涉及文件：`app/rss.xml/route.ts`、`lib/content/rss.ts`、`site.config.ts`、`app/(site)/about/page.tsx`
- 验收标准：US5-AC1、US6-AC1
- 完成判据：`curl -I /rss.xml` 为 `application/rss+xml`；关于页含社交链接与 6 条友链。
