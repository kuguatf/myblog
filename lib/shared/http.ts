import { NextResponse } from "next/server";

export type ErrorCode =
  | "INVALID_INPUT"
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "SLUG_CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  SLUG_CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  INTERNAL: 500,
};

export function fail(code: ErrorCode, message: string, field?: string) {
  return NextResponse.json(
    { error: { code, message, ...(field ? { field } : {}) } },
    { status: STATUS[code], headers: { "Cache-Control": "no-store" } },
  );
}

export const noStore = { "Cache-Control": "no-store" } as const;

export function okJson<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: noStore });
}

// zod 4 的 $ZodIssue.message 是可选的，这里两种形态都收，缺省给一句人能看懂的
export function zodFail(issue: { path: PropertyKey[]; message?: string }) {
  return fail("INVALID_INPUT", issue.message ?? "字段格式不正确", String(issue.path[0] ?? ""));
}

export function serverError(e: unknown) {
  console.error("[api] 未预期错误", e);
  return fail("INTERNAL", "服务器内部错误，详情见服务端日志");
}
