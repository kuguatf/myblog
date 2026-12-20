import { sqlite } from "@/lib/shared/db";
import { excerptOf } from "@/lib/shared/markdown";
import { slugify } from "@/lib/shared/slug";

/**
 * 查询层用 better-sqlite3 的 prepared statement（同步、可控、类型直观）。
 * drizzle 只保留 schema.ts 作为表结构的唯一来源；见 03-code.md 的偏差记录。
 */
export interface PostListItem {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  status: "draft" | "published";
  readingMinutes: number;
  heroImage: string | null;
  tags: string[];
  publishedAt: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface PostDetail extends PostListItem {
  content: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

interface Row {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  status: "draft" | "published";
  reading_minutes: number;
  hero_image: string | null;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

const TAGS_BY_POSTS = (n: number) =>
  `SELECT pt.post_id AS postId, t.name AS name
   FROM post_tags pt JOIN tags t ON t.id = pt.tag_id
   WHERE pt.post_id IN (${Array(n).fill("?").join(",")})
   ORDER BY t.name`;

function tagsOf(ids: number[]): Map<number, string[]> {
  const map = new Map<number, string[]>();
  if (ids.length === 0) return map;
  const rows = sqlite.prepare(TAGS_BY_POSTS(ids.length)).all(...ids) as Array<{
    postId: number;
    name: string;
  }>;
  for (const r of rows) {
    const list = map.get(r.postId) ?? [];
    list.push(r.name);
    map.set(r.postId, list);
  }
  return map;
}

function toItem(r: Row, tags: string[]): PostListItem {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    status: r.status,
    readingMinutes: r.reading_minutes,
    heroImage: r.hero_image,
    tags,
    publishedAt: r.published_at,
    updatedAt: r.updated_at,
    createdAt: r.created_at,
  };
}

export async function listPublished(opts: {
  page?: number;
  pageSize?: number;
  tag?: string;
  year?: string;
  month?: string;
}): Promise<Paged<PostListItem>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 20));

  const where = ["p.status = 'published'", "p.published_at IS NOT NULL"];
  const params: unknown[] = [];

  if (opts.tag) {
    where.push(
      "(EXISTS (SELECT 1 FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id AND (t.name = ? OR t.slug = ?)))",
    );
    params.push(opts.tag, slugify(opts.tag));
  }
  if (opts.year && /^\d{4}$/.test(opts.year)) {
    if (opts.month && /^(0?[1-9]|1[0-2])$/.test(opts.month)) {
      // US2-AC3：年 + 月精确过滤
      where.push("substr(p.published_at,1,7) = ?");
      params.push(`${opts.year}-${opts.month.padStart(2, "0")}`);
    } else {
      where.push("substr(p.published_at,1,4) = ?");
      params.push(opts.year);
    }
  }

  const cond = where.join(" AND ");
  const total =
    (sqlite.prepare(`SELECT count(*) AS n FROM posts p WHERE ${cond}`).get(...params) as { n: number }).n ?? 0;

  const rows = sqlite
    .prepare(
      `SELECT p.* FROM posts p WHERE ${cond}
       ORDER BY p.published_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, pageSize, (page - 1) * pageSize) as Row[];

  const map = tagsOf(rows.map((r) => r.id));
  return { items: rows.map((r) => toItem(r, map.get(r.id) ?? [])), total, page, pageSize };
}

export async function getPublishedBySlug(slug: string): Promise<PostDetail | null> {
  const row = sqlite
    .prepare("SELECT * FROM posts WHERE slug = ? AND status = 'published'")
    .get(slug) as Row | undefined;
  if (!row) return null;
  return { ...toItem(row, tagsOf([row.id]).get(row.id) ?? []), content: row.content };
}

export interface Neighbor {
  slug: string;
  title: string;
}

/**
 * 上一篇 / 下一篇：列表按 published_at 倒序，「上一篇」更新、「下一篇」更旧。
 * 同一天发布的按 id 兜底，避免顺序抖动。
 */
export async function getAdjacent(slug: string): Promise<{ prev: Neighbor | null; next: Neighbor | null }> {
  const cur = sqlite
    .prepare("SELECT published_at, id FROM posts WHERE slug = ? AND status = 'published'")
    .get(slug) as { published_at: string | null; id: number } | undefined;
  if (!cur) return { prev: null, next: null };

  const at = cur.published_at;
  const prevRow = sqlite
    .prepare(
      `SELECT slug, title FROM posts
        WHERE status = 'published' AND (published_at > ? OR (published_at = ? AND id > ?))
        ORDER BY published_at ASC, id ASC LIMIT 1`,
    )
    .get(at, at, cur.id) as Neighbor | undefined;
  const nextRow = sqlite
    .prepare(
      `SELECT slug, title FROM posts
        WHERE status = 'published' AND (published_at < ? OR (published_at = ? AND id < ?))
        ORDER BY published_at DESC, id DESC LIMIT 1`,
    )
    .get(at, at, cur.id) as Neighbor | undefined;

  return { prev: prevRow ?? null, next: nextRow ?? null };
}

export interface TagSummary {
  name: string;
  slug: string;
  count: number;
  latestTitle: string;
}

export function listTags(): TagSummary[] {
  return sqlite
    .prepare(
      `SELECT t.name AS name, t.slug AS slug, count(pt.post_id) AS count,
              (SELECT p2.title FROM posts p2
                 JOIN post_tags pt2 ON pt2.post_id = p2.id
                WHERE pt2.tag_id = t.id AND p2.status = 'published'
                ORDER BY p2.published_at DESC LIMIT 1) AS latestTitle
         FROM tags t
         JOIN post_tags pt ON pt.tag_id = t.id
         JOIN posts p ON p.id = pt.post_id AND p.status = 'published'
        GROUP BY t.id
        ORDER BY count DESC, t.name ASC`,
    )
    .all() as TagSummary[];
}

export interface SearchHit extends PostListItem {
  matchedIn: "title" | "excerpt" | "content";
}

/** 库内子串匹配（首版不做全文索引）。 */
export async function searchPosts(q: string, limit = 30): Promise<SearchHit[]> {
  const term = q.trim();
  if (!term) return [];
  const like = `%${term}%`;
  const rows = sqlite
    .prepare(
      `SELECT * FROM posts
        WHERE status = 'published'
          AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ?)
        ORDER BY published_at DESC LIMIT ?`,
    )
    .all(like, like, like, limit) as Row[];

  const map = tagsOf(rows.map((r) => r.id));
  const lower = term.toLowerCase();
  return rows.map((r) => {
    const matchedIn = r.title.toLowerCase().includes(lower)
      ? "title"
      : r.excerpt.toLowerCase().includes(lower)
        ? "excerpt"
        : "content";
    return { ...toItem(r, map.get(r.id) ?? []), matchedIn };
  });
}

/* ---------------------------------- 后台 ---------------------------------- */

export async function listForAdmin(opts: {
  status?: "draft" | "published";
  page?: number;
  pageSize?: number;
}): Promise<Paged<PostListItem>> {
  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 50));
  const cond = opts.status ? "WHERE status = ?" : "";
  const params: unknown[] = opts.status ? [opts.status] : [];

  const total = (sqlite.prepare(`SELECT count(*) AS n FROM posts ${cond}`).get(...params) as { n: number }).n ?? 0;
  const rows = sqlite
    .prepare(`SELECT * FROM posts ${cond} ORDER BY updated_at DESC LIMIT ? OFFSET ?`)
    .all(...params, pageSize, (page - 1) * pageSize) as Row[];

  const map = tagsOf(rows.map((r) => r.id));
  return { items: rows.map((r) => toItem(r, map.get(r.id) ?? [])), total, page, pageSize };
}

export async function countByStatus(): Promise<{ all: number; published: number; draft: number }> {
  const all = (sqlite.prepare("SELECT count(*) AS n FROM posts").get() as { n: number }).n;
  const published = (
    sqlite.prepare("SELECT count(*) AS n FROM posts WHERE status = 'published'").get() as { n: number }
  ).n;
  return { all, published, draft: all - published };
}

export async function getById(id: number): Promise<PostDetail | null> {
  const row = sqlite.prepare("SELECT * FROM posts WHERE id = ?").get(id) as Row | undefined;
  if (!row) return null;
  return { ...toItem(row, tagsOf([row.id]).get(row.id) ?? []), content: row.content };
}

export { excerptOf };
