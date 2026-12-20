import { NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifyCredentials } from "@/lib/admin/auth";
import { fail, serverError, zodFail } from "@/lib/shared/http";

const body = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = body.safeParse(raw);
    if (!parsed.success) return zodFail(parsed.error.issues[0]);

    const { username, password } = parsed.data;
    const ok = await verifyCredentials(username, password);
    if (!ok) {
      // 固定 300ms，抹掉账号是否存在的时间差
      await new Promise((r) => setTimeout(r, 300));
      return fail("UNAUTHORIZED", "账号或密码不正确");
    }

    const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    res.cookies.set(SESSION_COOKIE, await signSession(), sessionCookieOptions);
    return res;
  } catch (e) {
    return serverError(e);
  }
}
