import { NextResponse } from "next/server";
import { sqlite } from "@/lib/shared/db";

/** 健康检查：真实探一次库（SELECT 1）。库不可用返回 503。 */
export async function GET() {
  try {
    sqlite.prepare("SELECT 1 AS ok").get();
    return NextResponse.json(
      { status: "ok", db: "ok", uptime: Math.round(process.uptime()) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("[health] 数据库探活失败", e);
    return NextResponse.json(
      { status: "degraded", db: "error", uptime: Math.round(process.uptime()) },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
