import { z } from "zod";

/** 文章入参的唯一事实源：POST /api/posts 与 PUT /api/posts/:id 共用。 */
export const statusEnum = z.enum(["draft", "published"]);

export const postInputSchema = z.object({
  title: z.string().min(1, "标题不能为空").max(200, "标题最长 200 字"),
  slug: z.string().max(200).optional().default(""),
  content: z.string().max(200_000, "正文超长").default(""),
  tags: z
    .array(z.string().min(1).max(32))
    .max(10, "标签最多 10 个")
    .default([])
    .transform((arr) => Array.from(new Set(arr.map((t) => t.trim()).filter(Boolean)))),
  status: statusEnum.default("draft"),
  heroImage: z.string().startsWith("/uploads/").nullable().optional(),
  excerpt: z.string().max(300).optional(),
});

export type PostInput = z.infer<typeof postInputSchema>;
