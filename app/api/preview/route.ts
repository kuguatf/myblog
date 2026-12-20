import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { okJson, serverError, zodFail } from "@/lib/shared/http";
import { renderMarkdown } from "@/lib/shared/markdown";

const body = z.object({ content: z.string().max(200_000, "正文超长") });

/** 与详情页同一个 renderMarkdown()（ADR-0003），保证预览即线上。 */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const parsed = body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodFail(parsed.error.issues[0]);
    return okJson(await renderMarkdown(parsed.data.content));
  } catch (e) {
    return serverError(e);
  }
}
