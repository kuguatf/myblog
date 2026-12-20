import { sqlite } from "@/lib/shared/db";
import { excerptOf, readingMinutesOf } from "@/lib/shared/markdown";
import { slugify, uniqueSlug } from "@/lib/shared/slug";

export interface PostInput {
  title: string;
  slug?: string;
  content: string;
  tags: string[];
  status: "draft" | "published";
  heroImage?: string | null;
  excerpt?: string;
}

export class SlugConflict extends Error {
  constructor(slug: string) {
    super(`slug 已存在：${slug}`);
  }
}

interface Row {
  id: number;
  slug: string;
  status: "draft" | "published";
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

const nowIso = () => new Date().toISOString();

function slugTaken(slug: string, exceptId?: number): boolean {
  const row = sqlite.prepare("SELECT id FROM posts WHERE slug = ?").get(slug) as { id: number } | undefined;
  return !!row && row.id !== exceptId;
}

function attachTags(postId: number, names: string[]) {
  const findTag = sqlite.prepare("SELECT id FROM tags WHERE name = ?");
  const insertTag = sqlite.prepare("INSERT INTO tags (name, slug) VALUES (?, ?)");
  const link = sqlite.prepare("INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)");
  for (const name of names) {
    const hit = findTag.get(name) as { id: number } | undefined;
    const tagId = hit?.id ?? Number(insertTag.run(name, slugify(name)).lastInsertRowid);
    link.run(postId, tagId);
  }
}

export function createPost(input: PostInput) {
  const explicit = input.slug?.trim();
  const base = slugify(explicit || input.title);
  if (explicit && slugTaken(base)) throw new SlugConflict(base);
  const slug = explicit ? base : uniqueSlug(base, (s) => slugTaken(s));
  const now = nowIso();

  const tx = sqlite.transaction(() => {
    const info = sqlite
      .prepare(
        `INSERT INTO posts (slug, title, excerpt, content, status, reading_minutes, hero_image, created_at, updated_at, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        slug,
        input.title,
        input.excerpt?.trim() || excerptOf(input.content),
        input.content,
        input.status,
        readingMinutesOf(input.content),
        input.heroImage ?? null,
        now,
        now,
        input.status === "published" ? now : null,
      );
    const id = Number(info.lastInsertRowid);
    attachTags(id, input.tags);
    return { id, slug, status: input.status };
  });
  return tx();
}

export function updatePost(id: number, input: PostInput) {
  const current = sqlite.prepare("SELECT * FROM posts WHERE id = ?").get(id) as Row | undefined;
  if (!current) return null;

  const wantSlug = input.slug?.trim() ? slugify(input.slug) : current.slug;
  if (slugTaken(wantSlug, id)) throw new SlugConflict(wantSlug);

  const now = nowIso();
  // US10-AC1：draft → published 首次写入 publishedAt；已发布再保存不覆盖
  const publishedAt = input.status === "published" ? (current.published_at ?? now) : current.published_at;

  const tx = sqlite.transaction(() => {
    sqlite
      .prepare(
        `UPDATE posts SET slug = ?, title = ?, excerpt = ?, content = ?, status = ?,
                reading_minutes = ?, hero_image = ?, updated_at = ?, published_at = ?
          WHERE id = ?`,
      )
      .run(
        wantSlug,
        input.title,
        input.excerpt?.trim() || excerptOf(input.content),
        input.content,
        input.status,
        readingMinutesOf(input.content),
        input.heroImage ?? null,
        now,
        publishedAt,
        id,
      );
    sqlite.prepare("DELETE FROM post_tags WHERE post_id = ?").run(id);
    attachTags(id, input.tags);
    return { id, slug: wantSlug, status: input.status, updatedAt: now };
  });
  return tx();
}

export function setStatus(id: number, status: "draft" | "published") {
  const current = sqlite.prepare("SELECT * FROM posts WHERE id = ?").get(id) as Row | undefined;
  if (!current) return null;
  const now = nowIso();
  const publishedAt = status === "published" ? (current.published_at ?? now) : current.published_at;
  sqlite
    .prepare("UPDATE posts SET status = ?, published_at = ?, updated_at = ? WHERE id = ?")
    .run(status, publishedAt, now, id);
  return { id, status };
}

export function deletePost(id: number): boolean {
  const tx = sqlite.transaction(() => {
    const row = sqlite.prepare("SELECT id FROM posts WHERE id = ?").get(id);
    if (!row) return false;
    sqlite.prepare("DELETE FROM post_tags WHERE post_id = ?").run(id);
    sqlite.prepare("DELETE FROM posts WHERE id = ?").run(id);
    return true;
  });
  return tx();
}
