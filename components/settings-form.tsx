"use client";

import { useState } from "react";
import type { Friend, SiteSettings } from "@/lib/content/settings";

type Props = { initial: SiteSettings };

type Notice = { kind: "ok" | "err"; text: string } | null;

const field: React.CSSProperties = {
  width: "100%",
  border: "1px solid var(--line)",
  background: "transparent",
  color: "var(--ink)",
  borderRadius: 2,
  padding: "9px 11px",
  fontSize: 13.5,
  fontFamily: "inherit",
  outline: "none",
};

function Field({
  label,
  hint,
  children,
  wide,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label style={{ display: "block", gridColumn: wide ? "1 / -1" : undefined }}>
      <span style={{ display: "block", fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>
        {label}
      </span>
      {children}
      {hint ? <span style={{ display: "block", fontSize: 11.5, color: "var(--muted)", marginTop: 5 }}>{hint}</span> : null}
    </label>
  );
}

function friendsToText(friends: Friend[]) {
  return friends.map((f) => `${f.name} | ${f.desc} | ${f.url}`).join("\n");
}

function textToFriends(text: string): Friend[] | string {
  const rows = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const out: Friend[] = [];
  for (const [i, row] of rows.entries()) {
    const parts = row.split("|").map((p) => p.trim());
    if (parts.length < 3) return `第 ${i + 1} 行格式不对，应为「名称 | 一句描述 | 链接」`;
    const [name, desc, url] = parts;
    if (!name) return `第 ${i + 1} 行缺少名称`;
    if (!/^https?:\/\//.test(url)) return `第 ${i + 1} 行的链接要以 http:// 或 https:// 开头`;
    out.push({ name, desc, url });
  }
  return out;
}

export function SettingsForm({ initial }: Props) {
  const [form, setForm] = useState<SiteSettings>(initial);
  const [friendsText, setFriendsText] = useState(friendsToText(initial.friends));
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function save() {
    setNotice(null);
    const friends = textToFriends(friendsText);
    if (typeof friends === "string") {
      setNotice({ kind: "err", text: friends });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...form, friends }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ kind: "err", text: data?.error?.message ?? `保存失败（${res.status}）` });
        return;
      }
      setForm(data.settings as SiteSettings);
      setFriendsText(friendsToText((data.settings as SiteSettings).friends));
      setNotice({ kind: "ok", text: "已保存，站点页面即时生效" });
    } catch {
      setNotice({ kind: "err", text: "网络异常，没有保存成功" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="cfgcard">
        <div className="cfghead">
          <h2>站点信息</h2>
          <p>出现在页头、页脚、浏览器标题与 RSS 里。</p>
        </div>
        <div className="cfggrid">
          <Field label="站点名" hint="页头与浏览器标题用；建议 12 字以内">
            <input style={field} value={form.title} maxLength={40} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="副标题" hint="首页大标题下面那句">
            <input style={field} value={form.tagline} maxLength={80} onChange={(e) => set("tagline", e.target.value)} />
          </Field>
          <Field label="站点描述" hint="SEO description 与 RSS 描述，60–120 字最合适" wide>
            <textarea
              style={{ ...cssTextarea, minHeight: 64 }}
              value={form.description}
              maxLength={300}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>
          <Field label="作者名">
            <input style={field} value={form.authorName} maxLength={40} onChange={(e) => set("authorName", e.target.value)} />
          </Field>
          <Field label="联系邮箱">
            <input style={field} value={form.email} maxLength={120} onChange={(e) => set("email", e.target.value)} placeholder="留空则不在关于页显示" />
          </Field>
          <Field label="作者简介" hint="关于页顶部的作者引子" wide>
            <textarea
              style={{ ...cssTextarea, minHeight: 64 }}
              value={form.authorBio}
              maxLength={300}
              onChange={(e) => set("authorBio", e.target.value)}
            />
          </Field>
          <Field label="GitHub 链接" wide>
            <input style={field} value={form.github} maxLength={200} onChange={(e) => set("github", e.target.value)} placeholder="https://github.com/yourname" />
          </Field>
        </div>
      </section>

      <section className="cfgcard">
        <div className="cfghead">
          <h2>页脚</h2>
          <p>全站每一页底部都显示这两句。</p>
        </div>
        <div className="cfggrid">
          <Field label="页脚简介" wide>
            <textarea
              style={{ ...cssTextarea, minHeight: 56 }}
              value={form.footerBlurb}
              maxLength={300}
              onChange={(e) => set("footerBlurb", e.target.value)}
            />
          </Field>
          <Field label="页脚标语" wide>
            <input style={field} value={form.footerNote} maxLength={160} onChange={(e) => set("footerNote", e.target.value)} />
          </Field>
        </div>
      </section>

      <section className="cfgcard">
        <div className="cfghead">
          <h2>关于页</h2>
          <p>标题支持换行；正文空一行分段；友链一行一个。</p>
        </div>
        <div className="cfggrid">
          <Field label="大标题" hint="换行会被保留，例如「写代码，也写 / 为什么这么写」" wide>
            <textarea
              style={{ ...cssTextarea, minHeight: 56 }}
              value={form.aboutHeading}
              maxLength={80}
              onChange={(e) => set("aboutHeading", e.target.value)}
            />
          </Field>
          <Field label="正文" wide>
            <textarea
              style={{ ...cssTextarea, minHeight: 170 }}
              value={form.aboutText}
              maxLength={4000}
              onChange={(e) => set("aboutText", e.target.value)}
            />
          </Field>
          <Field label="友链" hint="格式：名称 | 一句描述 | 链接，一行一个；清空即隐藏友链区块" wide>
            <textarea
              style={{ ...cssTextarea, minHeight: 150, fontFamily: "var(--mono)", fontSize: 12.5 }}
              value={friendsText}
              onChange={(e) => setFriendsText(e.target.value)}
            />
          </Field>
        </div>
      </section>

      <div className="cfgfoot">
        {notice ? (
          <span role="status" style={{ color: notice.kind === "ok" ? "var(--ink)" : "var(--danger)", fontSize: 12.5 }}>
            {notice.text}
          </span>
        ) : (
          <span style={{ fontSize: 12.5, color: "var(--muted)" }}>改完点保存；未保存的改动只在当前页面里。</span>
        )}
        <button className="btn primary" type="button" onClick={() => void save()} disabled={saving}>
          {saving ? "保存中…" : "保存站点配置"}
        </button>
      </div>
    </>
  );
}

const cssTextarea = {
  width: "100%",
  border: "1px solid var(--line)",
  background: "transparent",
  color: "var(--ink)",
  borderRadius: 2,
  padding: "9px 11px",
  fontSize: 13.5,
  lineHeight: 1.7,
  fontFamily: "inherit",
  resize: "vertical" as const,
  outline: "none",
};

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    if (!current || !next || !repeat) {
      setNotice({ kind: "err", text: "三项都要填" });
      return;
    }
    if (next.length < 8 || next.length > 72) {
      setNotice({ kind: "err", text: "新口令需 8–72 位" });
      return;
    }
    if (next !== repeat) {
      setNotice({ kind: "err", text: "两次输入的新口令不一致" });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/settings/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setNotice({ kind: "err", text: data?.error?.message ?? `修改失败（${res.status}）` });
        return;
      }
      setCurrent("");
      setNext("");
      setRepeat("");
      setNotice({ kind: "ok", text: "口令已更新。其他设备上的登录已失效，这台保持在线。" });
    } catch {
      setNotice({ kind: "err", text: "网络异常，口令没有改动" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="cfgcard" onSubmit={(e) => void submit(e)}>
      <div className="cfghead">
        <h2>后台口令</h2>
        <p>
          改完立即生效：库里存哈希，其余已登录设备会被登出。忘记口令时，删掉库里这行即可退回
          <code style={{ fontFamily: "var(--mono)", fontSize: 12 }}> .env </code>里那份初始口令。
        </p>
      </div>
      <div className="cfggrid">
        <Field label="当前口令">
          <input
            style={field}
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </Field>
        <Field label="新口令" hint="至少 8 位">
          <input
            style={field}
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </Field>
        <Field label="再输一次">
          <input
            style={field}
            type="password"
            autoComplete="new-password"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
          />
        </Field>
      </div>
      <div className="cfgfoot">
        {notice ? (
          <span role="status" style={{ color: notice.kind === "ok" ? "var(--ink)" : "var(--danger)", fontSize: 12.5 }}>
            {notice.text}
          </span>
        ) : (
          <span style={{ fontSize: 12.5, color: "var(--muted)" }}>改口令会让其他浏览器上的会话失效。</span>
        )}
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "提交中…" : "更新口令"}
        </button>
      </div>
    </form>
  );
}
