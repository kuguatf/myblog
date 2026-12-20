"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** 列表页行内操作：发布/转草稿、删除。 */
export function PostActions({ id, status }: { id: number; status: "draft" | "published" }) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | "status" | "delete">(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy("status");
    setError(null);
    const next = status === "published" ? "draft" : "published";
    const res = await fetch(`/api/posts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) setError("状态切换失败");
    else router.refresh();
    setBusy(null);
  }

  async function remove() {
    if (!window.confirm("删除后不可恢复，确定？")) return;
    setBusy("delete");
    setError(null);
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 204) setError("删除失败");
    else router.refresh();
    setBusy(null);
  }

  return (
    <>
      <button className="btn sm" type="button" onClick={toggle} disabled={busy !== null}>
        {busy === "status" ? "…" : status === "published" ? "转草稿" : "发布"}
      </button>
      <button className="btn sm danger" type="button" onClick={remove} disabled={busy !== null}>
        {busy === "delete" ? "…" : "删除"}
      </button>
      {error ? (
        <div style={{ color: "var(--danger)", fontSize: 11, marginTop: 4 }} role="alert">
          {error}
        </div>
      ) : null}
    </>
  );
}
