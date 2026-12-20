import Link from "next/link";
import { listTags } from "@/lib/content/posts";

export const dynamic = "force-dynamic";

export default async function TagsPage() {
  const tags = listTags();

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>标签</h1>
        <p>文章聚成的主题，按篇数排序。点进去就是该主题的完整归档。</p>
      </div>

      {tags.length === 0 ? (
        <div className="empty" style={{ marginTop: 40 }}>
          <h3>还没有标签</h3>
          <p>标签来自文章，写第一篇的时候顺手加一个就够了。</p>
          <Link className="btn" href="/admin/posts/new">
            去写一篇
          </Link>
        </div>
      ) : (
        <div className="tags" style={{ marginTop: 40 }}>
          {tags.map((tag) => (
            <Link className="tagcard" href={`/posts?tag=${encodeURIComponent(tag.name)}`} key={tag.slug}>
              <div className="top">
                <h2>{tag.name}</h2>
                <span className="n">{tag.count} 篇</span>
              </div>
              <p>该标签下的全部文章，按发布时间倒序。</p>
              <div className="lat">最新：{tag.latestTitle}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
