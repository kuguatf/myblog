import Link from "next/link";
import type { ReactNode } from "react";
import { LogoutButton } from "./logout-button";

/** 后台外壳：左侧导航 + 右侧内容。 */
export function AdminShell({
  active,
  title,
  count,
  actions,
  children,
}: {
  active: "posts" | "new" | "settings";
  title: string;
  count?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const nav: Array<{ key: "posts" | "new" | "settings"; href: string; label: string }> = [
    { key: "posts", href: "/admin", label: "文章" },
    { key: "new", href: "/admin/posts/new", label: "写新文章" },
    { key: "settings", href: "/admin/settings", label: "站点配置" },
  ];

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          fang<span>·</span>notes
          <em>admin</em>
        </div>
        <nav className="snav">
          {nav.map((item) => (
            <Link key={item.key} href={item.href} aria-current={active === item.key ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
          <Link href="/">查看站点 →</Link>
        </nav>
        <div className="spacer" />
        <div className="who">
          已登录：管理员
          <br />
          <LogoutButton />
        </div>
      </aside>
      <main className="admin-main">
        <div className="top">
          <div>
            <h1>{title}</h1>
            {count ? <div className="cnt">{count}</div> : null}
          </div>
          {actions ? <div style={{ display: "flex", gap: 8 }}>{actions}</div> : null}
        </div>
        {children}
      </main>
    </div>
  );
}
