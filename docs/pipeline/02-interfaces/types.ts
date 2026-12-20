// 接口类型定义（阶段 3 产物，阶段 4b 落地时移入 lib/shared/types.ts）
// 与 02-interfaces/rest-api.md 一一对应；时间段一律 ISO 8601 字符串。

export type PostStatus = "draft" | "published";

export interface Tag {
  id: number;
  /** 显示名，保留原始大小写 */
  name: string;
  /** 规范化名（小写、空格转连字符），用于 URL 与唯一性 */
  slug: string;
}

export interface PostSummary {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  status: PostStatus;
  tags: string[];
  readingMinutes: number;
  heroImage: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

export interface PostDetail extends PostSummary {
  /** Markdown 原文，不是 HTML */
  content: string;
  createdAt: string;
}

export interface Heading {
  depth: 2 | 3;
  text: string;
  id: string;
}

export interface ApiError {
  error: {
    code:
      | "INVALID_INPUT"
      | "UNAUTHORIZED"
      | "NOT_FOUND"
      | "SLUG_CONFLICT"
      | "PAYLOAD_TOO_LARGE"
      | "UNSUPPORTED_MEDIA_TYPE"
      | "INTERNAL";
    message: string;
    field?: string;
  };
}

/* ---------- POST /api/posts · PUT /api/posts/:id ---------- */

export interface PostInput {
  title: string;
  /** 空字符串表示由服务端按标题生成并唯一化 */
  slug?: string;
  content: string;
  tags: string[];
  status: PostStatus;
  heroImage?: string | null;
}

export interface PostSaved {
  id: number;
  slug: string;
  status: PostStatus;
  updatedAt: string;
}

/* ---------- GET /api/posts ---------- */

export interface PostListQuery {
  status?: PostStatus;
  page?: number;
  pageSize?: number;
}

export interface PostListResponse {
  items: PostSummary[];
  total: number;
  page: number;
  pageSize: number;
}

/* ---------- POST /api/preview ---------- */

export interface PreviewRequest {
  content: string;
}

export interface PreviewResponse {
  html: string;
  headings: Heading[];
}

/* ---------- POST /api/upload ---------- */

export interface UploadResponse {
  url: string;
  width: number;
  height: number;
  bytes: number;
}

/* ---------- GET /api/health ---------- */

export interface HealthResponse {
  status: "ok" | "degraded";
  db: "ok" | "error";
  uptime: number;
}
