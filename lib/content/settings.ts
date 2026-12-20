import { sqlite } from "@/lib/shared/db";
import { site } from "@/site.config";

/**
 * 站点配置的读写。存 SQLite 的 settings 表，一行一组 JSON；
 * 读不到（新库、字段新增、值损坏）就用 site.config.ts 里的默认值兜底，
 * 所以后台只需要写「想改的那几个字段」，不用把整份配置都传上来。
 */
export type Friend = { name: string; desc: string; url: string };

export type SiteSettings = {
  title: string;
  tagline: string;
  description: string;
  authorName: string;
  authorBio: string;
  email: string;
  github: string;
  footerBlurb: string;
  footerNote: string;
  aboutHeading: string;
  aboutText: string;
  friends: Friend[];
};

export type AuthSettings = { passwordHash: string | null; sessionEpoch: number };

export const defaultSettings: SiteSettings = {
  title: site.title,
  tagline: site.tagline,
  description: site.description,
  authorName: site.author.name,
  authorBio: site.author.bio,
  email: "fang@example.com",
  github: "https://github.com/fang",
  footerBlurb: "自建的写作空间。没有推荐算法，没有评论区，只有一些认真记录过的技术现场。",
  footerNote: "一点颜色、一点留白，和一天三小时的耐心。",
  aboutHeading: "写代码，也写\n为什么这么写",
  aboutText: [
    `我是 ${site.author.name}，后端工程师，住在一台 NAS 和一堆容器旁边。白天写业务代码，晚上折腾自己的小服务——博客就是其中一个。`,
    "这里的东西大多来自「刚踩完坑、还热着」的时刻：为什么换掉了某个组件、某条 PRAGMA 到底改变了什么、一次误删之后我加了哪两层保险。写得尽量具体，因为抽象的道理我已经忘得差不多了。",
    "不接广告，不做付费墙，也不打算日更。大约每月两篇，每篇都当作给三个月后的自己留的说明书。",
  ].join("\n\n"),
  friends: site.friends.map((f) => ({ ...f })),
};

const DEFAULT_AUTH: AuthSettings = { passwordHash: null, sessionEpoch: 0 };

function readRow<T>(key: string): Partial<T> | null {
  const row = sqlite.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  if (!row) return null;
  try {
    const parsed = JSON.parse(row.value) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Partial<T>) : null;
  } catch {
    // 手工改坏了也不让全站 500，退回默认值并在日志里留痕
    console.warn(`[settings] ${key} 的 JSON 解析失败，已回落到默认值`);
    return null;
  }
}

function writeRow(key: string, value: unknown) {
  sqlite
    .prepare(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .run(key, JSON.stringify(value), new Date().toISOString());
}

/** 合并默认值与库里的覆盖项；数组字段整份替换，不做逐项合并（友链顺序要能手动排）。 */
export function getSiteSettings(): SiteSettings {
  const stored = readRow<SiteSettings>("site") ?? {};
  const merged = { ...defaultSettings } as SiteSettings;
  for (const key of Object.keys(defaultSettings) as Array<keyof SiteSettings>) {
    const v = stored[key];
    if (v === undefined || v === null) continue;
    if (key === "friends") {
      if (Array.isArray(v)) merged.friends = v as Friend[];
      continue;
    }
    if (typeof v === "string") merged[key] = v;
  }
  return merged;
}

export function saveSiteSettings(patch: Partial<SiteSettings>): SiteSettings {
  const current = readRow<SiteSettings>("site") ?? {};
  const next = { ...current };
  for (const key of Object.keys(defaultSettings) as Array<keyof SiteSettings>) {
    if (patch[key] !== undefined) {
      (next as Record<string, unknown>)[key] = patch[key];
    }
  }
  writeRow("site", next);
  return getSiteSettings();
}

export function getAuthSettings(): AuthSettings {
  const stored = readRow<AuthSettings>("auth") ?? {};
  return {
    passwordHash: typeof stored.passwordHash === "string" ? stored.passwordHash : null,
    sessionEpoch: typeof stored.sessionEpoch === "number" ? stored.sessionEpoch : 0,
  };
}

export function sessionEpoch(): number {
  return getAuthSettings().sessionEpoch;
}

/** 改口令：写入新哈希并把会话代次 +1，旧 Cookie 立刻作废。 */
export function setAdminPassword(passwordHash: string): number {
  const next = getAuthSettings().sessionEpoch + 1;
  writeRow("auth", { passwordHash, sessionEpoch: next });
  return next;
}
