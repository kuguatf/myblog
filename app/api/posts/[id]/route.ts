import { z } from "zod";
import { postInputSchema, statusEnum } from "@/lib/admin/post-input";
import { requireAdmin } from "@/lib/admin/auth";
import { SlugConflict, deletePost, setStatus, updatePost } from "@/lib/admin/repo";
import { getById } from "@/lib/content/posts";
import { fail, okJson, serverError, zodFail } from "@/lib/shared/http";

async function idParam(params: Promise<{ id: string }>) {
  const { id } = await params;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = await idParam(params);
  if (id === null) return fail("INVALID_INPUT", "id 必须是正整数", "id");
  try {
    const post = await getById(id);
    return post ? okJson(post) : fail("NOT_FOUND", "文章不存在");
  } catch (e) {
    return serverError(e);
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = await idParam(params);
  if (id === null) return fail("INVALID_INPUT", "id 必须是正整数", "id");
  try {
    const parsed = postInputSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodFail(parsed.error.issues[0]);
    const result = updatePost(id, parsed.data);
    return result ? okJson(result) : fail("NOT_FOUND", "文章不存在");
  } catch (e) {
    if (e instanceof SlugConflict) return fail("SLUG_CONFLICT", e.message, "slug");
    return serverError(e);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = await idParam(params);
  if (id === null) return fail("INVALID_INPUT", "id 必须是正整数", "id");
  try {
    return deletePost(id) ? new Response(null, { status: 204 }) : fail("NOT_FOUND", "文章不存在");
  } catch (e) {
    return serverError(e);
  }
}

/** 额外提供状态切换（列表页「转草稿/发布」用），语义上是 PUT 的窄化版本。 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = await idParam(params);
  if (id === null) return fail("INVALID_INPUT", "id 必须是正整数", "id");
  try {
    const parsed = z.object({ status: statusEnum }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodFail(parsed.error.issues[0]);
    const result = setStatus(id, parsed.data.status);
    return result ? okJson(result) : fail("NOT_FOUND", "文章不存在");
  } catch (e) {
    return serverError(e);
  }
}
