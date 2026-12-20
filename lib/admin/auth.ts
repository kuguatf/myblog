import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/shared/env";
import { getAuthSettings, sessionEpoch } from "@/lib/content/settings";
import { fail } from "@/lib/shared/http";

export const SESSION_COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 天

function secret() {
  return new TextEncoder().encode(env().AUTH_SECRET);
}

/** 后台改过口令就用库里的哈希，没改过仍用 .env 的（.env 是初始口令与救援通道）。 */
export function activePasswordHash(): string {
  return getAuthSettings().passwordHash ?? env().ADMIN_PASSWORD_HASH;
}

export async function verifyCredentials(username: string, password: string): Promise<boolean> {
  const e = env();
  const hash = activePasswordHash();
  if (username !== e.ADMIN_USER) {
    // 恒定时间：用户不存在也跑一次 bcrypt，避免通过响应时间探测账号
    await bcrypt.compare(password, hash);
    return false;
  }
  return bcrypt.compare(password, hash);
}

export async function signSession(): Promise<string> {
  return new SignJWT({ sub: "admin", epoch: sessionEpoch() })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function readSession(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.sub !== "admin") return false;
    // 改过口令 → 代次 +1 → 手里旧 Cookie 全部失效
    return payload.epoch === sessionEpoch();
  } catch {
    return false;
  }
}

/**
 * 后台页面（Server Component）的第一行。
 * proxy 只能验签、读不了 SQLite，所以「改过口令后旧 Cookie 作废」必须在这里判。
 */
export async function requireAdminPage(): Promise<void> {
  if (!(await readSession())) redirect("/admin/login");
}

/** Route Handler 的第一行：返回 Response 表示拒绝，null 表示放行。 */
export async function requireAdmin(): Promise<Response | null> {
  return (await readSession()) ? null : fail("UNAUTHORIZED", "未登录或会话已过期");
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
  secure: process.env.NODE_ENV === "production",
};
