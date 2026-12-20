import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/shared/env";

export const MAX_BYTES = 5 * 1024 * 1024;

const MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export type UploadResult =
  | { ok: true; url: string; bytes: number; deduped: boolean }
  | { ok: false; reason: "too_large" | "bad_type" };

/**
 * 存盘路径：data/uploads/<yyyy>/<mm>/<sha256 前 16 位>.<ext>
 * 文件名由内容决定，同一张图重复上传不产生副本（命中已有文件即视为去重）。
 */
export async function saveUpload(file: File): Promise<UploadResult> {
  const ext = MIME_EXT[file.type];
  if (!ext) return { ok: false, reason: "bad_type" };
  if (file.size > MAX_BYTES) return { ok: false, reason: "too_large" };

  const buf = Buffer.from(await file.arrayBuffer());
  const hash = createHash("sha256").update(buf).digest("hex").slice(0, 16);
  const now = new Date();
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dir = path.join(env().DATA_DIR, "uploads", yyyy, mm);
  const filename = `${hash}.${ext}`;
  const abs = path.join(dir, filename);

  let deduped = true;
  await mkdir(dir, { recursive: true });
  try {
    await writeFile(abs, buf, { flag: "wx" });
    deduped = false;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
  }

  return { ok: true, url: `/uploads/${yyyy}/${mm}/${filename}`, bytes: buf.length, deduped };
}

/** 读取上传文件，拒绝 `..` 与绝对路径（路径穿越）。 */
export function resolveUpload(segments: string[]): string | null {
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (!seg || seg === "." || seg === ".." || seg.includes("\\") || seg.includes("\0")) return null;
  }
  const root = path.resolve(env().DATA_DIR, "uploads");
  const target = path.resolve(root, ...segments);
  if (!target.startsWith(root + path.sep)) return null;
  return target;
}
