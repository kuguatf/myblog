import Link from "next/link";
import { Editor } from "@/components/editor";
import { getById } from "@/lib/content/posts";
import { requireAdminPage } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "编辑文章" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) {
    return (
      <div className="wrap" style={{ padding: "90px 0" }}>
        <div className="notfound">
          <div className="code">404</div>
          <h2>没有这篇文章</h2>
          <p>id 不合法。</p>
          <Link className="btn" href="/admin">
            回到后台列表
          </Link>
        </div>
      </div>
    );
  }

  const post = await getById(n);
  if (!post) {
    return (
      <div className="wrap" style={{ padding: "90px 0" }}>
        <div className="notfound">
          <div className="code">404</div>
          <h2>没有这篇文章</h2>
          <p>它可能已经被删除。</p>
          <Link className="btn" href="/admin">
            回到后台列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Editor
      initial={{
        id: post.id,
        title: post.title,
        slug: post.slug,
        content: post.content,
        tags: post.tags,
        status: post.status,
        heroImage: post.heroImage,
      }}
    />
  );
}
