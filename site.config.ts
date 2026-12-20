import type { Metadata } from "next";

/** 站点配置：标题、作者、导航、友链都在这里，页面不再硬编码。 */
export const site = {
  title: "fang·notes",
  tagline: "把每一件做过的事，写成可复用的答案",
  description:
    "关于 SQLite、Next.js、自建服务与家用网络的记录。写给三个月后忘光细节的自己，也写给正好搜到这里的你。",
  url: process.env.SITE_URL ?? "http://127.0.0.1:3100",
  language: "zh-CN",
  author: {
    name: "fang",
    bio: "写后端的，偶尔碰前端。喜欢把折腾过的坑写下来，让下一次的自己少踩一遍。",
  },
  nav: [
    { href: "/", label: "首页" },
    { href: "/posts", label: "归档" },
    { href: "/tags", label: "标签" },
    { href: "/about", label: "关于" },
  ],
  social: [
    { key: "gh", label: "github.com/fang", href: "https://github.com/fang" },
    { key: "@", label: "fang@example.com", href: "mailto:fang@example.com" },
    { key: "rss", label: "/rss.xml", href: "/rss.xml" },
  ],
  friends: [
    { name: "阿岚的笔记本", desc: "写 Rust 与编译器，偶尔更新，篇篇扎实。", url: "https://alan.dev" },
    { name: "半山", desc: "摄影与随笔，和代码无关的那一半生活。", url: "https://banshan.photo" },
    { name: "碎纸机", desc: "运维事故复盘合集，读起来很解压。", url: "https://shredder.io" },
    { name: "旧键盘", desc: "硬件、机械键盘与自制固件。", url: "https://oldkeyboard.net" },
    { name: "夜航", desc: "独立开发者的产品日志。", url: "https://nightflight.app" },
    { name: "灶台", desc: "认真做饭的人写的认真食谱。", url: "https://zaotai.kitchen" },
  ],
} as const;

export const siteMetadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.title}` },
  description: site.description,
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
};
