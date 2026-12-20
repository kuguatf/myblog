import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { site } from "@/site.config";
import { getSiteSettings } from "@/lib/content/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = getSiteSettings();
  return {
    metadataBase: new URL(site.url),
    title: { default: s.title, template: `%s · ${s.title}` },
    description: s.description,
    alternates: { types: { "application/rss+xml": "/rss.xml" } },
  };
}
export const viewport: Viewport = { themeColor: "#f7f3ec" };

const themeScript = `try{var s=localStorage.getItem('theme');var d=s==='dark'||s==='light'?s:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=d}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
