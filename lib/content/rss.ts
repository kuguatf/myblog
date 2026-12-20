import { site } from "../../site.config";
import { getSiteSettings } from "./settings";
import type { PostListItem } from "./posts";

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** RFC 822（RSS 2.0 pubDate 要求），例如 Sun, 20 Dec 2026 21:30:00 +0800 */
export function rfc822(iso: string): string {
  const d = new Date(iso);
  return d.toUTCString().replace("GMT", "+0000");
}

export function buildRss(items: PostListItem[], limit = 20): string {
  const settings = getSiteSettings();
  const base = site.url.replace(/\/$/, "");
  const entries = items
    .filter((p) => p.status === "published" && p.publishedAt)
    .slice(0, limit)
    .map((p) => {
      const link = `${base}/posts/${encodeURIComponent(p.slug)}`;
      const cats = p.tags.map((t) => `      <category>${esc(t)}</category>`).join("\n");
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">${esc(p.slug)}</guid>
      <pubDate>${rfc822(p.publishedAt!)}</pubDate>
      <description>${esc(p.excerpt)}</description>
${cats}
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(settings.title)}</title>
    <link>${esc(base)}</link>
    <description>${esc(settings.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${rfc822(new Date().toISOString())}</lastBuildDate>
${entries}
  </channel>
</rss>
`;
}
