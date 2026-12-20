# T-04 鉴权

- 目标：bcrypt 校验 + jose HS256 Cookie(7d) + proxy 粗筛 + `requireAdmin()` 双层。
- 涉及文件：`lib/admin/auth.ts`、`proxy.ts`、`app/api/auth/login/route.ts`、`app/api/auth/logout/route.ts`、`components/login-form.tsx`、`components/logout-button.tsx`
- 验收标准：US8-AC1、US8-AC2、US8-AC3
- 完成判据：未登录 `/admin` → 307 到登录页；错口令 401；正确口令拿到 `session` Cookie。
- 坑：`.env` 里 bcrypt 哈希的 `$` 必须转义为 `\$`，否则 Next 的变量展开会把哈希吃掉（已修）。
