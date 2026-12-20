import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/**
 * 第一层守卫（粗筛）：只保护 /admin/** 的页面。Next 16 起此文件约定名为 proxy。
 * 第二层是每个写接口里的 requireAdmin()（ADR-0004）。
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  const token = req.cookies.get("session")?.value;
  let authed = false;
  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.AUTH_SECRET ?? "");
      const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
      authed = payload.sub === "admin";
    } catch {
      authed = false;
    }
  }
  if (authed) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
