# T-01 数据库与仓储基础

- 目标：SQLite 建库建表、连接单例、slug 生成、Markdown 渲染管线。
- 涉及文件：`lib/shared/db.ts`、`lib/shared/schema.ts`、`lib/shared/env.ts`、`lib/shared/slug.ts`、`lib/shared/markdown.ts`、`data/blog.db`
- 依赖接口：无（被 T-02/T-03 依赖）
- 验收标准：US3-AC1（渲染管线）、US9-AC1（slug 唯一）
- 完成判据：`npm run build` 通过；`sqlite3 data/blog.db .schema` 能看到 posts/tags/post_tags 与两个索引。
- 备注：查询层用 better-sqlite3 prepared statement，drizzle 只保留 schema 定义（见 03-code.md 偏差）。
