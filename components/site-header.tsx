"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/site.config";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader({ title }: { title: string }) {
  const [head, ...rest] = title.split("·");
  const pathname = usePathname() || "/";

  return (
    <header className="site">
      <div className="wrap hd">
        <Link className="brand" href="/">
          {head}
          {rest.length ? (
            <>
              <span>·</span>
              {rest.join("·")}
            </>
          ) : null}
        </Link>
        <nav className="mainnav">
          {site.nav.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="hd-actions">
          <Link className="icon-btn" href="/search" aria-label="搜索" style={{ display: "grid", placeItems: "center" }}>
            ⌕
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
