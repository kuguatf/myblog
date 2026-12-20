"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MermaidRenderer } from "@/components/mermaid-renderer";

export interface EditorPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  tags: string[];
  status: "draft" | "published";
  heroImage: string | null;
}

export function Editor({ initial }: { initial?: EditorPost }) {
  const router = useRouter();
  const [id, setId] = useState<number | null>(initial?.id ?? null);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [status, setStatus] = useState<"draft" | "published">(initial?.status ?? "draft");
  const [heroImage, setHeroImage] = useState<string | null>(initial?.heroImage ?? null);
  const [html, setHtml] = useState("");
  const [headings, setHeadings] = useState<Array<{ depth: number; text: string; id: string }>>([]);
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<{ message: string; field?: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(!!initial?.slug);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runPreview = useCallback(async (md: string) => {
    setPreviewing(true);
    setPreviewError(null);
    try {
      const res = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: md }),
      });
      if (!res.ok) {
        setPreviewError(`预览接口返回 ${res.status}`);
        return;
      }
      const data = (await res.json()) as { html: string; headings: typeof headings };
      setHtml(data.html);
      setHeadings(data.headings ?? []);
    } catch {
      setPreviewError("预览请求失败（网络或服务端中断）");
    } finally {
      setPreviewing(false);
    }
  }, []);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void runPreview(content), 500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [content, runPreview]);

  function addTag() {
    const t = tagInput.trim();
    if (!t) return;
    if (tags.includes(t)) return setTagInput("");
    if (tags.length >= 10) return;
    setTags([...tags, t]);
    setTagInput("");
  }

  async function save(nextStatus: "draft" | "published") {
    if (!title.trim()) {
      setSaveError({ message: "标题不能为空", field: "title" });
      return;
    }
    setSaving(true);
    setSaveError(null);
    setNotice(null);
    const payload = {
      title: title.trim(),
      slug: slugLocked ? slug.trim() : "",
      content,
      tags,
      status: nextStatus,
      heroImage,
    };
    const res = id
      ? await fetch(`/api/posts/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    const data = (await res.json().catch(() => null)) as
      | { id?: number; slug?: string; status?: string; error?: { message: string; field?: string } }
      | null;

    if (!res.ok) {
      setSaveError(data?.error ?? { message: `保存失败（${res.status}）` });
      setSaving(false);
      return;
    }

    if (!id && data?.id) {
      setId(data.id);
      setSlug(data.slug ?? "");
      setSlugLocked(true);
      setStatus((data.status as "draft" | "published") ?? nextStatus);
      setNotice(nextStatus === "published" ? "已发布" : "已存为草稿");
      router.replace(`/admin/posts/${data.id}`);
    } else {
      setStatus(nextStatus);
      setNotice(nextStatus === "published" ? "已发布" : "已存为草稿");
      router.refresh();
    }
    setSaving(false);
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = (await res.json().catch(() => null)) as { url?: string; error?: { message: string } } | null;
    if (!res.ok || !data?.url) {
      setSaveError({ message: data?.error?.message ?? "上传失败" });
      return;
    }
    setHeroImage(data.url);
    setUploadedUrl(data.url);
    setNotice("上传成功：已设为题图，也可插入正文");
  }

  return (
    <div className="editor-body">
      <div className="topbar">
        <Link className="btn sm" href="/admin">
          ← 返回列表
        </Link>
        <h1>{id ? "编辑文章" : "写新文章"}</h1>
        <span className={`pill ${status === "published" ? "pub" : "draft"}`}>
          {status === "published" ? "已发布" : "草稿"}
        </span>
        <span className="grow" />
        {notice ? <span style={{ fontSize: 12, color: "var(--ok)" }}>{notice}</span> : null}
        <button className="btn" type="button" onClick={() => save("draft")} disabled={saving}>
          {saving ? "保存中…" : "存草稿"}
        </button>
        <button className="btn primary" type="button" onClick={() => save("published")} disabled={saving}>
          {saving ? "…" : "发布"}
        </button>
      </div>

      <div className="metaarea">
        <input
          className="titleinput"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="标题：一句话说清这篇解决什么问题"
          aria-label="标题"
          autoFocus={!id}
        />
        <div className="metarow">
          <span className="f">
            路径
            <span className="prefix">/posts/</span>
            <input
              value={slug}
              onChange={(e) => {
                setSlugLocked(true);
                setSlug(e.target.value);
              }}
              placeholder="留空则按标题自动生成"
              aria-label="slug"
            />
          </span>
          <span className="f">
            标签
            <span className="tagbox">
              {tags.map((t) => (
                <button
                  className="t"
                  type="button"
                  key={t}
                  onClick={() => setTags(tags.filter((x) => x !== t))}
                  title="点击移除"
                >
                  {t} ×
                </button>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                onBlur={addTag}
                placeholder="加标签"
                aria-label="添加标签"
              />
            </span>
          </span>
          <label className="btn sm" style={{ cursor: "pointer" }}>
            {heroImage ? "换题图" : "上传题图"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              hidden
              onChange={(e) => void upload(e.target.files?.[0])}
            />
          </label>
          {heroImage ? (
            <button className="btn sm" type="button" onClick={() => setHeroImage(null)}>
              移除题图
            </button>
          ) : null}
          {uploadedUrl ? (
            <button
              className="btn sm"
              type="button"
              title="把图片 Markdown 追加到正文末尾"
              onClick={() => {
                setContent((c) => `${c.trimEnd()}\n\n![图片](${uploadedUrl})\n`);
                setNotice("已插入正文");
              }}
            >
              插入正文
            </button>
          ) : null}
          <span className="hint" style={{ fontSize: 11.5 }}>
            {heroImage ?? "无题图时详情页显示渐变占位"}
          </span>
        </div>
        {saveError ? (
          <div className="errline" role="alert">
            {saveError.message}
            {saveError.field === "slug" ? "（换个路径再试）" : ""}
          </div>
        ) : null}
      </div>

      {previewing ? (
        <div className="banner">
          <span>
            <span className="spinner" />
            正在渲染预览…
          </span>
          <span>{content.length} 字符</span>
        </div>
      ) : previewError ? (
        <div className="banner" style={{ color: "var(--danger)" }}>
          <span>{previewError}</span>
          <button className="btn sm" type="button" onClick={() => void runPreview(content)}>
            重试
          </button>
        </div>
      ) : null}

      <div className="workspace">
        <div className="pane">
          <div className="panehead">
            <span>Markdown</span>
            <span className="grow" />
            <span>{content.replace(/\s/g, "").length} 字</span>
          </div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            spellCheck={false}
            aria-label="Markdown 正文"
            placeholder={"## 小标题\n\n从这里开始写。\n\n```ts\nconst a = 1\n```"}
          />
        </div>
        <div className="pane">
          <div className="panehead">
            <span>预览</span>
            <span className="grow" />
            <span>与线上同一管线</span>
          </div>
          <div className="preview">
            {content.trim() ? (
              <>
                <div id="preview-body" className="prose" dangerouslySetInnerHTML={{ __html: html }} />
                <MermaidRenderer scopeId="preview-body" trigger={html} />
              </>
            ) : (
              <p style={{ color: "var(--muted)", fontSize: 14 }}>左边写下什么，这里就显示什么。</p>
            )}
          </div>
        </div>
      </div>

      {headings.length > 0 ? null : null}
    </div>
  );
}
