import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE,
  requireAdmin,
  sessionCookieOptions,
  signSession,
  verifyCredentials,
} from "@/lib/admin/auth";
import { env } from "@/lib/shared/env";
import { setAdminPassword } from "@/lib/content/settings";
import { fail, serverError, zodFail } from "@/lib/shared/http";

const body = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8, "新口令至少 8 位").max(72, "bcrypt 只认前 72 字节"),
});

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const parsed = body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return zodFail(parsed.error.issues[0]);

    const { currentPassword, newPassword } = parsed.data;
    if (!(await verifyCredentials(env().ADMIN_USER, currentPassword))) {
      return fail("UNAUTHORIZED", "当前口令不正确", "currentPassword");
    }
    if (currentPassword === newPassword) {
      return fail("INVALID_INPUT", "新口令不能与当前口令相同", "newPassword");
    }

    setAdminPassword(await bcrypt.hash(newPassword, 12));
    // 代次已 +1，旧 Cookie 全部失效；给当前这次操作换一张新票，免得刚改完就被踢下线
    const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    res.cookies.set(SESSION_COOKIE, await signSession(), sessionCookieOptions);
    return res;
  } catch (e) {
    return serverError(e);
  }
}
