# ADR-0004: 单管理员鉴权 — 环境变量账号 + bcrypt 哈希 + jose 签名会话 Cookie

- 状态：已接受
- 日期：2026-12-20
- 决策者：代理（依据 `00-requirements.md` 已定假设第 1 条，闸门 1 用户已通过）
- 相关阶段：2 / 3 / 4b / 6
- 取代/被取代：无

## 背景

需求：只有站长能改内容（US8），开放注册明确不做，管理员只有 1 个账号且账号密码来自环境变量（`00-requirements.md` 已定假设）。安全要求：密码只存哈希、会话 Cookie 必须 httpOnly + SameSite=Lax、写接口全部校验登录、登录失败返回 401 且不回显密码。

## 决策

- 账号存 `ADMIN_USER`，密码只存 **bcrypt 哈希** 于 `ADMIN_PASSWORD_HASH`（`bcryptjs` 3.x，cost 12，纯 JS 实现，避免原生模块二次编译）。
- 登录成功签发 **JWT 会话**（`jose` 6.x，HS256，`AUTH_SECRET` ≥ 32 字节），写入 Cookie：`httpOnly`、`secure`（生产）、`sameSite=lax`、`path=/`、`maxAge=7d`。
- 校验分两层：`middleware.ts` 只做粗筛（有无有效签名、未过期则放行到页面层），真正的权限判定在每个写接口的 `requireAdmin()` 里——middleware 不能成为唯一防线。
- 登录接口对失败做固定 300ms 延迟与统一错误文案，避免通过响应时间枚举。

## 备选方案

- **NextAuth/Auth.js**：为单账号引入整套 provider/session 抽象与数据库 adapter，配置面大于收益。否决。
- **iron-session 加密 Cookie**：同样可行，但需要额外依赖且轮换密钥语义不如 JWT 明确。否决（作为等价备选记录）。
- **HTTP Basic Auth（Nginx 层）**：最省代码，但无法做"登录页 + 401 文案 + 登出"，也无法给后台页面渲染当前用户态。否决。
- **无鉴权（仅本地）**：违反 US8-AC1/AC2。否决。

## 理由与后果

理由：无数据库会话表，登出即删 Cookie，重启不掉线；`jose` 在现代 Node 上无需额外原生依赖；两层校验让"忘加守卫"变成 401 而不是数据泄露。

负面后果：改密码必须重新生成哈希并重启进程；JWT 无法单个吊销（只有 7 天自然过期），因此**改密后必须轮换 `AUTH_SECRET`** 才能立即踢掉旧会话——写进 runbook。Cookie 不含用户态数据，只有 `sub` 与 `exp`。

触发重新评估的条件：需要多账号、需要"记住我/多设备登出"、或需要对接外部 IdP。

## 引用

被 `01-selection.md`、`02-interfaces/`（`/api/auth/login`、`/api/auth/logout`）、`03-code.md`、`04-tests.md`（US8 用例）、`06-ops/runbook.md`（轮换密钥）引用。
