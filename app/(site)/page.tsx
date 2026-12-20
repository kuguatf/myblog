import Link from "next/link";
import { listPublished, listTags } from "@/lib/content/posts";
import { getSiteSettings } from "@/lib/content/settings";

export const dynamic = "force-dynamic";

function mmdd(iso: string | null) {
  return iso ? `${iso.slice(5, 7)} / ${iso.slice(8, 10)}` : "—";
}

export default async function HomePage() {
  const s = getSiteSettings();
  const [{ items, total }, tags] = await Promise.all([
    listPublished({ pageSize: 6 }),
    Promise.resolve(listTags()),
  ]);

  return (
    <>
      <section className="hero">
        <div className="art" />
        <div className="inner wrap">
          <div className="kicker">notes · {new Date().getFullYear()}</div>
          <h1>{s.tagline}</h1>
          <p>{s.description}</p>
          <div className="byline">
            <span>{s.authorName}</span>
            <span>{total} 篇已发布</span>
          </div>
        </div>
      </section>

      <div className="wrap">
        <div className="grid">
          <div>
            <div className="sect-label">
              <h2>最新文章</h2>
              <Link href="/posts">全部 {total} 篇 →</Link>
            </div>

            {items.length === 0 ? (
              <div className="empty">
                <h3>还没有文章</h3>
                <p>第一篇写完之后，这里会长出内容。</p>
                <Link className="btn" href="/admin/posts/new">
                  去后台写一篇
                </Link>
              </div>
            ) : (
              items.map((post) => (
                <article className="post" key={post.id}>
                  <div className="date">{mmdd(post.publishedAt)}</div>
                  <div>
                    <h3>
                      <Link href={`/posts/${encodeURIComponent(post.slug)}`}>{post.title}</Link>
                    </h3>
                    <p>{post.excerpt}</p>
                    <div>
                      {post.tags.map((tag) => (
                        <Link className="chip" href={`/posts?tag=${encodeURIComponent(tag)}`} key={tag}>
                          #{tag}
                        </Link>
                      ))}
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          <aside className="rail">
            <section>
              <h3>关于作者</h3>
              <div className="author">
                <div className="avatar" />
                <div>
                  <strong>{s.authorName}</strong>
                  <p>{s.authorBio}</p>
                </div>
              </div>
            </section>

            <section>
              <h3>常用标签</h3>
              <div>
                {tags.slice(0, 6).map((tag) => (
                  <Link className="chip" href={`/posts?tag=${encodeURIComponent(tag.name)}`} key={tag.slug}>
                    {tag.name}
                  </Link>
                ))}
                {tags.length === 0 ? <span style={{ fontSize: 13, color: "var(--muted)" }}>还没有标签</span> : null}
              </div>
            </section>

            <section>
              <h3>订阅</h3>
              <div className="rss-box">
                新文章发布时会同步推送到 RSS，不需要注册。
                <br />
                <Link href="/rss.xml">/rss.xml →</Link>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
