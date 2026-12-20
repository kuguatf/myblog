import Link from "next/link";
import { listPublished, listTags } from "@/lib/content/posts";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export default async function PostsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; tag?: string; year?: string; month?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const tag = sp.tag?.trim() || undefined;
  const year = sp.year?.trim() || undefined;
  const month = sp.month?.trim() || undefined;

  const [{ items, total }, allTags] = await Promise.all([
    listPublished({ page, pageSize: PAGE_SIZE, tag, year, month }),
    Promise.resolve(listTags()),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const years = Array.from(
    new Set(
      (await listPublished({ pageSize: 100 })).items
        .map((p) => p.publishedAt?.slice(0, 4))
        .filter((y): y is string => !!y),
    ),
  ).sort((a, b) => Number(b) - Number(a));

  const query = (over: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { tag, year, month, page: undefined as string | undefined, ...over };
    if (merged.tag) u.set("tag", merged.tag);
    if (merged.year) u.set("year", merged.year);
    if (merged.month) u.set("month", merged.month);
    if (merged.page && merged.page !== "1") u.set("page", merged.page);
    const s = u.toString();
    return `/posts${s ? `?${s}` : ""}`;
  };

  const groups: Array<{ year: string; items: typeof items }> = [];
  for (const post of items) {
    const y = post.publishedAt?.slice(0, 4) ?? "未发布";
    const last = groups[groups.length - 1];
    if (last && last.year === y) last.items.push(post);
    else groups.push({ year: y, items: [post] });
  }

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>归档</h1>
        <p>
          按时间倒序排列，共 {total} 篇。可以按标签或年份过滤，或去{" "}
          <Link href="/search" style={{ color: "var(--accent)" }}>
            搜索
          </Link>{" "}
          里找更细的东西。
        </p>
      </div>

      <div className="filters">
        <span className="lab">标签</span>
        <Link className="chip" href={query({ tag: undefined })} aria-pressed={undefined}>
          全部
        </Link>
        {allTags.slice(0, 8).map((t) => (
          <Link
            key={t.slug}
            className="chip"
            href={query({ tag: t.name })}
            aria-pressed={tag === t.name ? true : undefined}
          >
            {t.name}
          </Link>
        ))}
        <span className="lab" style={{ marginLeft: 8 }}>
          年份
        </span>
        <Link className="chip" href={query({ year: undefined })} aria-pressed={undefined}>
          全部年份
        </Link>
        {years.map((y) => (
          <Link key={y} className="chip" href={query({ year: y })} aria-pressed={year === y ? true : undefined}>
            {y}
          </Link>
        ))}
        {tag || year || month ? (
          <Link className="clear" href="/posts">
            清除筛选
          </Link>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="empty" style={{ marginTop: 34 }}>
          <h3>这个筛选下没有文章</h3>
          <p>换个标签，或者把筛选清掉。</p>
          <Link className="btn" href="/posts">
            清除筛选
          </Link>
        </div>
      ) : (
        groups.map((g) => (
          <section className="yeargroup" key={g.year}>
            <div className="year">
              <h2>{g.year}</h2>
              <span>{g.items.length} 篇</span>
            </div>
            <ul className="archive">
              {g.items.map((post) => (
                <li key={post.id}>
                  <Link href={`/posts/${encodeURIComponent(post.slug)}`}>
                    <span className="adate">{post.publishedAt?.slice(5, 10).replace("-", ".") ?? ""}</span>
                    <h3>{post.title}</h3>
                    <span className="ameta">
                      {post.readingMinutes} 分钟
                      {post.tags.map((t) => (
                        <em key={t}>{t}</em>
                      ))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {totalPages > 1 ? (
        <div className="pager">
          <span>
            第 {page} 页 / 共 {totalPages} 页
          </span>
          <div className="nums">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) =>
              n === page ? (
                <span key={n} aria-current="page">
                  {n}
                </span>
              ) : (
                <Link key={n} href={query({ page: String(n) })}>
                  {n}
                </Link>
              ),
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
