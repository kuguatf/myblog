import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { AdminShell } from "@/components/admin-shell";
import { PostActions } from "@/components/post-actions";
import { countByStatus, listForAdmin } from "@/lib/content/posts";

export const dynamic = "force-dynamic";
export const metadata = { title: "后台 · 文章" };

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  const status = sp.status === "draft" || sp.status === "published" ? sp.status : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const [{ items }, counts] = await Promise.all([
    listForAdmin({ status, page, pageSize: 50 }),
    Promise.resolve(countByStatus()),
  ]);

  const tab = (href: string, label: string, n: number, active: boolean) => (
    <Link href={href} aria-current={active ? "page" : undefined}>
      {label}
      <span>{n}</span>
    </Link>
  );

  return (
    <AdminShell
      active="posts"
      title="文章"
      count={`共 ${counts.all} 篇 · ${counts.published} 已发布 · ${counts.draft} 草稿`}
      actions={
        <Link className="btn primary" href="/admin/posts/new">
          写新文章
        </Link>
      }
    >
      <div className="tabs">
        {tab("/admin", "全部", counts.all, !status)}
        {tab("/admin?status=published", "已发布", counts.published, status === "published")}
        {tab("/admin?status=draft", "草稿", counts.draft, status === "draft")}
      </div>

      {items.length === 0 ? (
        <div className="empty" style={{ marginTop: 24 }}>
          <h3>{counts.all === 0 ? "这里还没有文章" : "这个筛选下没有文章"}</h3>
          <p>{counts.all === 0 ? "草稿箱和已发布的都算空。从写下第一行标题开始。" : "换个状态标签看看。"}</p>
          <Link className="btn primary" href="/admin/posts/new">
            写一篇
          </Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="list">
            <thead>
              <tr>
                <th style={{ width: "44%" }}>标题 / 路径</th>
                <th style={{ width: 78 }}>状态</th>
                <th>标签</th>
                <th style={{ width: 132 }}>更新时间</th>
                <th style={{ width: 200, textAlign: "right" }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((post) => (
                <tr key={post.id}>
                  <td className="title">
                    <Link href={`/admin/posts/${post.id}`}>{post.title}</Link>
                    <span className="slug">/posts/{post.slug}</span>
                  </td>
                  <td>
                    <span className={`pill ${post.status === "published" ? "pub" : "draft"}`}>
                      {post.status === "published" ? "已发布" : "草稿"}
                    </span>
                  </td>
                  <td className="celltags">
                    {post.tags.length === 0 ? (
                      <span style={{ color: "var(--muted)" }}>—</span>
                    ) : (
                      post.tags.map((t) => (
                        <span className="chip" key={t}>
                          {t}
                        </span>
                      ))
                    )}
                  </td>
                  <td className="time">{post.updatedAt.slice(0, 16).replace("T", " ")}</td>
                  <td className="ops">
                    <Link className="btn sm" href={`/admin/posts/${post.id}`}>
                      编辑
                    </Link>
                    <PostActions id={post.id} status={post.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
