import Link from "next/link";
import { getSiteSettings } from "@/lib/content/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "关于" };

export default function AboutPage() {
  const s = getSiteSettings();
  const friends = s.friends;
  const headingLines = s.aboutHeading.split("\n").filter((l) => l.trim());
  const paragraphs = s.aboutText
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const social: Array<{ key: string; label: string; href: string }> = [];
  if (s.github) social.push({ key: "gh", label: s.github.replace(/^https?:\/\//, ""), href: s.github });
  if (s.email) social.push({ key: "@", label: s.email, href: `mailto:${s.email}` });
  social.push({ key: "rss", label: "/rss.xml", href: "/rss.xml" });

  return (
    <div className="wrap">
      <div className="hero-about">
        <div className="portrait">
          <span className="cap">自拍占位 · 图层叠的不是人，是段落</span>
        </div>
        <div>
          <div className="kicker">about</div>
          <h1 className="display">
            {headingLines.map((line, i) => (
              <span key={i}>
                {line}
                {i < headingLines.length - 1 ? <br /> : null}
              </span>
            ))}
          </h1>
          <div className="bio">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div className="social">
            {social.map((item) => (
              <a href={item.href} key={item.key} rel="noreferrer">
                <span className="k">{item.key}</span>
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <section className="friends">
        <div className="head">
          <h2>友链</h2>
          <span>{friends.length} 个邻居 · 定期清理失效的</span>
        </div>
        {friends.length === 0 ? (
          <div className="note">
            友链还是一张空表。
            {s.email ? `想交换链接的话，发邮件到 ${s.email}。` : "想交换链接的话，发邮件给我。"}
          </div>
        ) : (
          <div className="fgrid">
            {friends.map((f) => (
              <a className="fcard" href={f.url} key={f.url} rel="noreferrer">
                <strong>{f.name}</strong>
                <p>{f.desc}</p>
                <span className="u">{f.url.replace(/^https?:\/\//, "")}</span>
              </a>
            ))}
          </div>
        )}
      </section>

      <p style={{ marginTop: 40, fontSize: 13, color: "var(--muted)" }}>
        想聊点什么？
        {s.email ? (
          <a href={`mailto:${s.email}`} style={{ color: "var(--accent)" }}>
            {` 发邮件 `}
          </a>
        ) : (
          <Link href="/about" style={{ color: "var(--accent)" }}>
            {" 发邮件 "}
          </Link>
        )}
        比评论区可靠。
      </p>
    </div>
  );
}
