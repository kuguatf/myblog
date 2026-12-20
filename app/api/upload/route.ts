import { requireAdmin } from "@/lib/admin/auth";
import { MAX_BYTES, saveUpload } from "@/lib/admin/uploads";
import { fail, okJson, serverError } from "@/lib/shared/http";

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return fail("INVALID_INPUT", "缺少文件字段 file", "file");
    if (file.size > MAX_BYTES) return fail("PAYLOAD_TOO_LARGE", "图片不能超过 5MB", "file");

    const result = await saveUpload(file);
    if (!result.ok) {
      return result.reason === "too_large"
        ? fail("PAYLOAD_TOO_LARGE", "图片不能超过 5MB", "file")
        : fail("UNSUPPORTED_MEDIA_TYPE", "只支持 png / jpeg / webp / gif", "file");
    }
    return okJson({ url: result.url, bytes: result.bytes, deduped: result.deduped }, 201);
  } catch (e) {
    return serverError(e);
  }
}
