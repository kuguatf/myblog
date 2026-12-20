import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { resolveUpload } from "@/lib/admin/uploads";

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await params;
  const abs = resolveUpload(segments);
  if (!abs) return new Response("Not Found", { status: 404 });

  try {
    const buf = await readFile(abs);
    const type = TYPES[extname(abs).toLowerCase()] ?? "application/octet-stream";
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not Found", { status: 404 });
  }
}
