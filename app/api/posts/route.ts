import { z } from "zod";
import { postInputSchema, statusEnum } from "@/lib/admin/post-input";
import { requireAdmin } from "@/lib/admin/auth";
import { SlugConflict, createPost } from "@/lib/admin/repo";
import { listForAdmin } from "@/lib/content/posts";
import { fail, okJson, serverError, zodFail } from "@/lib/shared/http";

const listQuery = z.object({
  status: statusEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const url = new URL(req.url);
    const parsed = listQuery.safeParse(Object.fromEntries(url.searchParams));
    if (!parsed.success) return zodFail(parsed.error.issues[0]);
    return okJson(await listForAdmin(parsed.data));
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const parsed = postInputSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodFail(parsed.error.issues[0]);
    return okJson(createPost(parsed.data), 201);
  } catch (e) {
    if (e instanceof SlugConflict) return fail("SLUG_CONFLICT", e.message, "slug");
    return serverError(e);
  }
}
