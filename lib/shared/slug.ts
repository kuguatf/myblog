/**
 * slug 生成：保留字母、数字、中日韩文字，其余转连字符。
 * 说明（偏差已登记）：契约示例是拼音（yong-wal-...），这里不做汉字转拼音，
 * 中文标题会得到含中文的 slug（URL 里自动 percent-encode），可读且无需额外依赖。
 */
export function slugify(input: string): string {
  const s = input
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/['"“”‘’]/g, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return s || "post";
}

/** 在给定库里查重后唯一化：foo、foo-2、foo-3…… */
export function uniqueSlug(base: string, exists: (slug: string) => boolean): string {
  let slug = base;
  let n = 2;
  while (exists(slug)) slug = `${base}-${n++}`;
  return slug;
}
