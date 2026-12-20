import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as schema from "./schema";

/**
 * 单例连接。ADR-0002：SQLite + WAL，同步访问，写操作串行（单管理员场景够用）。
 * 建表用幂等 DDL，不引入 migration 工具；改表结构时同步改这里与 schema.ts。
 */
const DATA_DIR = process.env.DATA_DIR ?? "data";
const DB_FILE = process.env.DB_FILE ?? path.join(DATA_DIR, "blog.db");

const DDL = `
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  reading_minutes INTEGER NOT NULL DEFAULT 1,
  hero_image TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_posts_status_published ON posts (status, published_at DESC);
CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS post_tags (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);
CREATE INDEX IF NOT EXISTS idx_post_tags_tag ON post_tags (tag_id);
-- 站点配置：一行一组 JSON。改结构不用改表，读不出来时回落到 site.config.ts 的默认值。
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

type Holder = { sqlite: Database.Database; db: ReturnType<typeof drizzle<typeof schema>> };

const globalForDb = globalThis as unknown as { __myblogDb?: Holder };

function open(): Holder {
  mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const sqlite = new Database(DB_FILE);
  // 先设 busy_timeout，再切 WAL：构建期多个 worker 同时打开库时，
  // journal_mode 需要短暂的排他锁，没有 busy_timeout 会直接 SQLITE_BUSY。
  sqlite.pragma("busy_timeout = 5000");
  for (const p of ["journal_mode = WAL", "synchronous = NORMAL", "foreign_keys = ON"]) {
    try {
      sqlite.pragma(p);
    } catch (e) {
      console.warn(`[db] pragma 设置失败（可忽略，WAL 是持久设置）：${p}`, (e as Error).message);
    }
  }
  sqlite.exec(DDL);
  return { sqlite, db: drizzle(sqlite, { schema }) };
}

const holder = globalForDb.__myblogDb ?? open();
if (process.env.NODE_ENV !== "production") globalForDb.__myblogDb = holder;

export const sqlite = holder.sqlite;
export const db = holder.db;
export { schema };
