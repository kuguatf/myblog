import Link from "next/link";
import { getSiteSettings } from "@/lib/content/settings";

export function SiteFooter() {
  const s = getSiteSettings();
  const [head, ...rest] = s.title.split("·");
  return (
    <footer className="site">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <div className="brand" style={{ marginBottom: 14 }}>
              {head}
              {rest.length ? (
                <>
                  <span>·</span>
                  {rest.join("·")}
                </>
              ) : null}
            </div>
            <p style={{ margin: 0, lineHeight: 1.8 }}>{s.footerBlurb}</p>
          </div>
          <div>
            <h4>栏目</h4>
            <div>
              <Link href="/posts">归档</Link>
              <br />
              <Link href="/tags">标签</Link>
              <br />
              <Link href="/search">搜索</Link>
              <br />
              <Link href="/about">关于与友链</Link>
            </div>
          </div>
          <div>
            <h4>订阅</h4>
            <div>
              <Link href="/rss.xml">RSS 全文输出</Link>
              <br />
              <span style={{ color: "var(--muted)" }}>邮件订阅（未开放）</span>
            </div>
          </div>
        </div>
        <div className="foot-wide" style={{ marginTop: 44, borderTop: "1px solid var(--line)", paddingTop: 20 }}>
          <span>© {new Date().getFullYear()} {s.authorName} · 保留所有权利</span>
          <span>{s.footerNote}</span>
        </div>
      </div>
    </footer>
  );
}
