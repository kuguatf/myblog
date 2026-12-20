import Link from "next/link";
import { searchPosts } from "@/lib/content/posts";

export const dynamic = "force-dynamic";

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRe(term)})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === term.toLowerCase() ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const q = ((await searchParams).q ?? "").trim();
  const results = q ? await searchPosts(q) : [];

  return (
    <div className="wrap">
      <div className="search-head">
        <div className="kicker" style={{ marginBottom: 18 }}>
          search
        </div>
        <form className="searchbox" action="/search" method="get">
          <input name="q" defaultValue={q} placeholder="搜点什么…" aria-label="搜索关键词" />
          <button type="submit">搜索</button>
        </form>
        <div className="hint">在标题、摘要与正文里做子串匹配，按发布时间排序。多个词请分开搜。</div>
        <div className="chips">
          {["sqlite", "WAL", "Next.js", "备份", "Tailwind"].map((word) => (
            <Link className="chip" href={`/search?q=${encodeURIComponent(word)}`} key={word}>
              {word}
            </Link>
          ))}
        </div>
      </div>

      {!q ? (
        <div className="idle">
          <h3>输入关键词开始搜索</h3>
          <p>没有关键词时这里保持空白，比返回一堆无关结果更诚实。</p>
          <Link className="btn" href="/posts">
            浏览归档
          </Link>
        </div>
      ) : results.length === 0 ? (
        <div className="idle">
          <h3>没找到相关文章</h3>
          <p>关键词「{q}」在已发布的文章里没有出现。</p>
          <p style={{ fontSize: 12.5 }}>试试更短的词，或者去归档里按标签翻。</p>
          <Link className="btn" href="/posts">
            浏览归档
          </Link>
        </div>
      ) : (
        <>
          <div className="resultbar">
            <span>
              共 {results.length} 条结果 · 关键词「{q}」
            </span>
            <span>库内子串匹配</span>
          </div>
          {results.map((r) => (
            <div className="result" key={r.id}>
              <div className="path">/posts/{r.slug}</div>
              <h2>
                <Link href={`/posts/${encodeURIComponent(r.slug)}`}>
                  <Highlight text={r.title} term={q} />
                </Link>
              </h2>
              <p>
                <Highlight text={r.excerpt} term={q} />
              </p>
              <div className="tags">
                <span style={{ marginRight: 10 }}>{r.publishedAt?.slice(0, 10)}</span>
                {r.tags.map((t) => (
                  <em key={t}>{t}</em>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
