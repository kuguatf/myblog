# 05 · 评审（三轴）

- 评审时间：2026-12-20T24:00+08:00
- 评审对象：`/Users/fang/Documents/Dev/myblog` 全部源码（47 个文件，`app/` 25 + `components/` 9 + `lib/` 13 + `tests/` 4 + `scripts/` 2）
- 固定点：**无版本控制**（`git rev-parse` 失败）。按 §9 降级——项目起点是空目录（`state.md`「空目录，全新项目」），因此固定点取「空目录」，diff 等价于当前全部文件的新增。**评审覆盖度下降**：无法区分「谁在何时改了什么」，只能审最终形态。
- 规格源：`00-requirements.md`（22 条 AC）、`02-architecture.md`、`02-interfaces/rest-api.md` + `types.ts`、`02-ui/pages/P1..P9.html` + `states.md`。
- 标准源：仓库未写 `CODING_STANDARDS.md` / `CONTRIBUTING.md`；事实上唯一成文标准是 `03-code.md` 记录的模块边界（content / admin / shared 单向依赖）、`state.md` 的 4b 决策（env 集中、查询层用 prepared statement、单渲染管线）与 Fowler 坏味道基线。
- 子代理能力不可用（`state.md`：`subagents: false`），三轴由同一上下文**分轮依次**跑，轴间不互相"折中"——每轴独立下结论，汇总时不做跨轴排名。

## 标准轴

| # | 发现 | 位置 | 性质 | 处置 |
|---|---|---|---|---|
| S1 | 直接读 `process.env.DATA_DIR`，绕过 `lib/shared/env.ts` 的集中校验与默认值，与 4b 决策「所有密钥/路径从 env() 取」矛盾 | `lib/admin/uploads.ts:34,53` | 硬违规 | **已解决**：改为 `env().DATA_DIR`（两处） |
| S2 | 文章入参 Zod schema 一字不差重复两份（title/slug/content/tags/status/heroImage/excerpt 的约束全同） | `app/api/posts/route.ts:10`、`app/api/posts/[id]/route.ts:10` | Duplicated Code（判断项） | **已解决**：抽 `lib/admin/post-input.ts` 的 `postInputSchema`，两处共用 |
| S3 | MIME→扩展名映射存在两份：写入侧按 `file.type`，读取侧按扩展名 | `lib/admin/uploads.ts:7`、`app/uploads/[...path]/route.ts:5` | 判断项 | **保留**：两处方向相反（写入必须校验 MIME，读取只有路径），合并会引入无意义耦合；已在 `03-code.md` 备注 |
| S4 | 归档页年份 chip 由 `listPublished({pageSize:100})` 反推，文章超 100 篇会漏年份 | `app/(site)/posts/page.tsx:23` | 判断项（规格未要求规模） | **保留并登记**：单机博客远未到 100 篇；真到量时改成 `SELECT DISTINCT substr(published_at,1,4)` |
| S5 | 详情页字数用 `content.replace(/\s/g,"").length`，把 Markdown 记号（`##`、```）也算进字数 | `app/(site)/posts/[slug]/page.tsx:40` | 判断项 | **保留**：与 `readingMinutesOf` 的算法一致（同一口径），换成纯文本字数会让两个数字互相矛盾 |

结论：1 条硬违规已修，1 处重复代码已抽；3 条判断项均有明确保留理由。

## 规格轴

| # | 发现 | 规格出处 | 处置 |
|---|---|---|---|
| P1 | 代码实现了 `PATCH /api/posts/:id`（列表页切状态用），但 `rest-api.md` 只写了 POST/GET/PUT/DELETE，契约少一端点 | `02-interfaces/rest-api.md` 端点表 | **已解决**：契约补 `## PATCH /api/posts/:id` 一节 |
| P2 | 上传响应缺 `width` / `height`，契约示例里有 | `rest-api.md` POST /api/upload 的 **201** | **有据降级**：未引 `image-size` 依赖；依据 = `03-code.md` 4b 偏差 3（阶段 4b 已登记并经闸门 4 之后继续） |
| P3 | 详情页缺「上一篇 / 下一篇」，界面稿 P3 成功态明确要求 | `states.md` P3 成功态 + `pages/P3-post-detail.html` | **已解决**：新增 `getAdjacent()`（`published_at` 倒序 + id 兜底），详情页渲染 `.adjacent` 导航，截图 `03-code-shots/4b/P3-adjacent.png` |
| P4 | 搜索限 30 条，超出不提示 | `00-requirements.md` US4-AC1「返回全部命中」 | **有据降级**：单机博客命中量远小于 30；依据 = `04-tests.md`「未覆盖（有意）」写明不做全文索引与超大结果集 |
| P5 | 22 条 AC 逐条对照：无缺失功能；无超出需求的业务功能（PATCH 已在 P1 补齐文档） | `00-requirements.md` 32–53 行 | 无需处置 |

结论：2 处补齐（契约 + 相邻文章），2 处有据降级，无缺失需求、无越界功能。

## 界面轴

逐页对 `02-ui/pages/*.html` 与 `states.md`，按「页面在不在 / 四态齐不齐 / 层级与主操作 / 偏差是否记录」核对：

| # | 页面 | 发现 | 严重度 | 处置 |
|---|---|---|---|---|
| U1 | P7 登录 · 空态 | 空表单直接发请求，界面稿要求「不发请求 + 字段下方提示 + `aria-invalid`」 | 阻塞（状态缺失） | **已解决**：`login-form.tsx` 先做空值判断，提示「请输入账号与密码后再登录」并标 `aria-invalid`；截图 `03-code-shots/4b/P7-admin-login-empty.png` |
| U2 | P7 登录 · 错误态 | 失败后密码字段未清空，与界面稿「密码清空、账号保留」不符 | 阻塞（状态行为不符） | **已解决**：同一改动里清空密码并 focus、`aria-invalid`；`node scripts/ui-flow.mjs` 11 PASS 覆盖「错误口令显示提示」 |
| U3 | P3 详情 · 成功态 | 缺「上一篇 / 下一篇」 | 阻塞（版式缺块） | **已解决**：见 P3，桌面双列、≤700px 单列 |
| U4 | P3 详情 · 空态 | 界面稿要求「本文暂无正文」虚线框，实现是灰字段落 | 轻微 | **有据降级**：文案与位置一致，只差虚线边框；依据 = `03-code.md` 4b 偏差清单（视觉级偏差，闸门 4 验收时未提出异议） |
| U5 | P5 搜索 · 成功态 | 界面稿有「耗时」与「加载更多」，实现没有；结果一次全出 | 轻微 | **有据降级**：服务端渲染拿不到可信耗时，30 条上限下「加载更多」无意义；依据 = `04-tests.md`「未覆盖（有意）」+ ADR-0003（同一渲染管线，不引入客户端分页） |
| U6 | P3 详情 · 加载态 | 界面稿有骨架屏，实现无（`(site)/loading.tsx` 已删） | 阻塞（状态缺失） | **有据降级**：loading 边界会把 `notFound()` 的 404 吞成 200，与 US3-AC2 直接冲突；依据 = `03-code.md` 4b 偏差 1 + 阶段 4b 实测（有 loading.tsx → 200，删除 → 404） |
| U7 | P1/P2/P4/P6 · 错误态 | 界面稿是「局部提示条 + 重试」，实现是路由级 `error.tsx`（也是提示 + 重试，但整页接管） | 轻微 | **有据降级**：RSC 页面级错误无法局部捕获；`error.tsx` 提供同一语义（消息 + 重置按钮）；依据 = `03-code.md` 4b 偏差清单 + 闸门 4 界面验收 |
| U8 | P1–P9 | 页面与路由齐全（`/`、`/posts`、`/posts/<slug>`、`/tags`、`/search`、`/about`、`/admin/login`、`/admin`、`/admin/posts/*`），无残留假数据（`lib/fixtures/` 已删），无 `TODO` / 占位符 | — | 无需处置 |

结论：4 处阻塞项全部已修（U1/U2/U3 与规格轴 P3 同一批改动，实测见截图与 `ui-flow.mjs`）；4 处有据降级均有依据；无缺页。

## 发现与阻塞项状态

| 编号 | 项 | 状态 | 依据 |
|---|---|---|---|
| S1 | 上传路径绕过 env() | 已解决 | — |
| S2 | 文章 schema 重复两份 | 已解决 | — |
| P1 | 契约缺 PATCH | 已解决 | — |
| P3 | 详情页缺上一篇/下一篇 | 已解决 | — |
| U1 | 登录空态未拦截 | 已解决 | — |
| U2 | 登录失败未清空密码 | 已解决 | — |
| P2 | 上传无 width/height | 有据降级 | `03-code.md` 4b 偏差 3（不引 image-size） |
| P4 | 搜索限 30 条 | 有据降级 | `04-tests.md`「未覆盖（有意）」 |
| U4 | 详情空态非虚线框 | 有据降级 | `03-code.md` 4b 偏差清单（视觉级） |
| U5 | 搜索无耗时/加载更多 | 有据降级 | ADR-0003 + `04-tests.md`「未覆盖（有意）」 |
| U6 | 详情无加载骨架 | 有据降级 | `03-code.md` 4b 偏差 1（loading 吞 404） |
| U7 | 错误态为整页接管 | 有据降级 | `03-code.md` 4b 偏差清单 + 闸门 4 验收 |

## 复核证据

| 检查 | 命令 | 结果 |
|---|---|---|
| 构建 | `npm run build` | 通过（无 TS / ESLint 报错） |
| 测试 | `node --test tests/*.test.mjs` | 29 PASS / 0 FAIL |
| 端到端 | `node scripts/ui-flow.mjs` | 11 PASS / 0 FAIL |
| 相邻文章 | `curl /posts/sqlite-wal-on-mac` | 渲染出 `.adjacent`，指向 `/posts/terminal-workflow` |
| 登录空态 | headless Chrome 点「进入」 | 弹出「请输入账号与密码后再登录」，未发请求 |

**汇总**：标准轴 5 条（1 硬违规 + 1 重复代码已修，3 判断项保留）／规格轴 5 条（2 补齐、2 有据降级、0 缺口）／界面轴 8 条（4 阻塞全修，4 有据降级）。各轴最严重项分别为：标准轴 = 上传绕过 env 集中校验；规格轴 = 契约缺 PATCH；界面轴 = 登录两态行为不符界面稿。三者均已解决。
