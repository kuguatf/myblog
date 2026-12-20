import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MermaidRenderer } from "@/components/mermaid-renderer";
import { getAdjacent, getPublishedBySlug } from "@/lib/content/posts";
import { renderMarkdown } from "@/lib/shared/markdown";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBySlug(decodeURIComponent(slug));
  if (!post) return { title: "文章不存在" };
  return { title: post.title, description: post.excerpt };
}

export default async function PostDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedBySlug(decodeURIComponent(slug));
  if (!post) notFound();

  const [{ html, headings, hasMermaid }, adjacent] = await Promise.all([
    renderMarkdown(post.content),
    getAdjacent(post.slug),
  ]);
  const toc = headings.filter((h) => h.depth === 2 || h.depth === 3);

  return (
    <div className="wrap">
      <Link className="back" href="/posts">
        ← 归档
      </Link>

      <div className="art-head">
        <div className="kicker">{post.tags[0] ?? "notes"}</div>
        <h1>{post.title}</h1>
        {post.excerpt ? <p className="dek">{post.excerpt}</p> : null}
        <div className="meta">
          <span>{post.publishedAt?.slice(0, 10) ?? ""}</span>
          <span>{post.readingMinutes} 分钟阅读</span>
          <span>{post.content.replace(/\s/g, "").length} 字</span>
          {post.tags.map((tag) => (
            <Link className="chip" href={`/posts?tag=${encodeURIComponent(tag)}`} key={tag}>
              #{tag}
            </Link>
          ))}
        </div>
      </div>

      {post.heroImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="heroimg" src={post.heroImage} alt="" style={{ objectFit: "cover", width: "100%" }} />
      ) : (
        <div className="heroimg">
          <span className="cap">题图占位 · 已在后台留空</span>
        </div>
      )}

      <div className="body-grid">
        {post.content.trim() ? (
          <>
            <article id="post-body" className="prose" dangerouslySetInnerHTML={{ __html: html }} />
            {hasMermaid ? <MermaidRenderer scopeId="post-body" /> : null}
          </>
        ) : (
          <article className="prose">
            <p style={{ color: "var(--muted)" }}>本文暂无正文。</p>
          </article>
        )}

        {toc.length > 0 ? (
          <aside className="toc">
            <h4>本文目录</h4>
            {toc.map((h) => (
              <a key={h.id} href={`#${encodeURIComponent(h.id)}`} className={h.depth === 3 ? "sub" : undefined}>
                {h.text}
              </a>
            ))}
          </aside>
        ) : null}
      </div>

      {adjacent.prev || adjacent.next ? (
        <nav className="adjacent" aria-label="相邻文章">
          {adjacent.prev ? (
            <Link href={`/posts/${encodeURIComponent(adjacent.prev.slug)}`}>
              <span className="lab">← 上一篇</span>
              <strong>{adjacent.prev.title}</strong>
            </Link>
          ) : (
            <span />
          )}
          {adjacent.next ? (
            <Link href={`/posts/${encodeURIComponent(adjacent.next.slug)}`} className="next">
              <span className="lab">下一篇 →</span>
              <strong>{adjacent.next.title}</strong>
            </Link>
          ) : null}
        </nav>
      ) : null}

      <div className="art-foot wrap" style={{ padding: 0 }}>
        <span>写于 {post.publishedAt?.slice(0, 10) ?? ""} · 最后更新 {post.updatedAt.slice(0, 10)}</span>
        {post.tags[0] ? <Link href={`/posts?tag=${encodeURIComponent(post.tags[0])}`}>同标签更多 →</Link> : null}
      </div>
    </div>
  );
}
