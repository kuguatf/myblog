# 文档同步记录

> 每通过一个闸门后追加一段，带时间戳与触发阶段。只追加，不重写历史段。

## 同步段 1 — 2026-12-20T21:12+08:00（触发：闸门 1 通过）

**动作表**

| 动作 | 文件 | 说明 |
|---|---|---|
| 新建 | `README.md` | 项目总览 + 技术栈一句话版 + 文档地图 + 命令占位（命令待阶段 4a 补齐） |
| 定稿 | `docs/pipeline/00-requirements.md` | 闸门 1 通过，6 条默认假设转为正式约束 |
| 新增 | `docs/pipeline/01-selection.md`、`adr/ADR-0001..0007` | 属于阶段 2，本段仅登记它们成为新的"事实之家" |
| 未改 | 其他既有文档 | 本轮无旧文件修改，故无 diff 确认 |

**归家检查**

- 需求与验收标准 → 唯一家在 `00-requirements.md`；`README.md` 只链接不复述。
- 9 个页面与四态 → 唯一家在 `00-requirements.md` 的「界面清单」；阶段 3 的 `02-ui/` 将引用页号，不复制四态文本。
- 技术取舍 → 唯一家在各自 ADR；`01-selection.md` 表格只放结论与编号。

**改旧文件的 diff 确认**：无（本轮所有写入均为新建文件）。

**链接检查**：`check-links.sh --dir docs/pipeline` → 无断链（exit 0）；`check-links.sh --dir .` → 无断链（exit 0）。`README.md` 的 5 条相对链接、`01-selection.md` 与 ADR 互引全部可达。

## 同步段 2 — 2026-12-20T21:41+08:00（触发：闸门 2 通过）

**动作表**

| 动作 | 文件 | 说明 |
|---|---|---|
| 新建 | `docs/pipeline/adr/ADR-0001..0007` | 7 项取舍各自成家，`01-selection.md` 表格只引用编号 |
| 新建 | `docs/pipeline/01-selection.md` | 决策清单 + 选型依据 + 版本锁定 + 风险登记 |
| 新建 | `docs/pipeline/02-architecture.md`、`02-interfaces/*`、`02-ui/*` | 属于阶段 3，本段仅登记其为新的"事实之家" |
| 未改 | `README.md`、`00-requirements.md` | 本轮无修改，故无 diff 确认 |

**归家检查**

- 技术取舍 → 唯一家在 `adr/`；`01-selection.md` 与 `02-architecture.md` §10 只放结论与编号，不复述理由。
- 接口报文 → 唯一家在 `02-interfaces/rest-api.md`；`02-architecture.md` §7 只放端点总览表。
- 页面四态 → 唯一家在 `02-ui/states.md`；`00-requirements.md` 的界面清单保留需求侧口径，两者通过 P1–P9 编号对齐。

**改旧文件的 diff 确认**：无。

**链接检查**：`check-links.sh --dir docs/pipeline` → 无断链；`check-links.sh --dir .` → 无断链。ADR 互引、`02-ui/README.md` 指向的 9 个页面文件均存在。

## 同步段 3 — 2026-12-20T22:22+08:00（触发：闸门 3 通过）

**动作表**

| 动作 | 文件 | 说明 |
|---|---|---|
| 定稿 | `docs/pipeline/02-architecture.md`、`02-interfaces/rest-api.md`、`02-interfaces/types.ts` | 闸门 3 通过，架构与接口成为编码依据 |
| 定稿 | `docs/pipeline/02-ui/pages/P1..P9.html`、`02-ui/states.md`、`02-ui/README.md` | 闸门 3 通过，界面稿转为 4a 的照抄基线 |
| 新建 | `docs/pipeline/03-code.md` | 代码结构、启动命令、健康检查、页面清单、4b 待办（4a 阶段产物） |
| 修改 | `README.md` | 状态从"阶段 2 完成"改为"阶段 4a 完成"；补齐常用命令与目录说明（详见下方 diff 确认） |
| 修改 | `docs/pipeline/state.md` | 阶段推进到 4a，闸门 4 等待中；追加 4a 决策与 7 条变更日志 |

**归家检查**

- 启动命令 / 健康检查 / 页面清单 → 唯一家在 `03-code.md`；`README.md` 只给最短可跑命令，不重复页面四态口径。
- 页面四态 → 仍以 `02-ui/states.md` 为准；`03-code.md` 只登记"用 `?state=` 实现"，不复制描述。
- 代码目录结构 → 唯一家在 `03-code.md`；`README.md` 的目录段落只写一句职责，不列文件清单。
- 4b 待办 → 唯一家在 `03-code.md`「已知未实现」；`state.md` 只记阶段与闸门，不复述待办细节。

**改旧文件的 diff 确认**

- `README.md`：① "当前状态"一行由"阶段 2 完成，尚未开始编码"改为"阶段 4a 完成，等闸门 4"；② "常用命令"由占位段替换为 6 条真实命令 + 端口/四态说明 + 3 行目录速览；③ 文档地图新增 1 行指向 `03-code.md`。原有技术栈、文档地图 5 行未动。
- `state.md`：frontmatter `stage/gate/updated` 三个字段、当前阶段与闸门两行、新增 3 条 4a 决策、2 条降级/偏差、7 条变更日志；历史内容未删改。

**链接检查**：`check-links.sh --dir docs/pipeline` → 无断链；`check-links.sh --dir .` → 无断链。新增的 `03-code.md`、`03-code-shots/` 引用均指向已存在文件。

## 同步段 4 — 2026-12-20T22:50+08:00（触发：闸门 4 通过）

**动作表**

| 动作 | 文件 | 说明 |
|---|---|---|
| 定稿 | `docs/pipeline/03-code.md`（4a 段） | 闸门 4 通过，骨架成为接线基线；页面清单与"已知未实现"保留原文 |
| 新建 | `docs/pipeline/03-code-shots/*.png`（15 张） | 4a 逐页截图，作为闸门 4 材料留档 |
| 修改 | `README.md` | 状态列为"阶段 4a 完成"，补一条"如何看骨架"（详见 diff 确认） |
| 未改 | `00-requirements.md`、`01-selection.md`、`02-architecture.md`、`02-ui/*` | 本轮无需求/选型/架构变化 |

**归家检查**

- 4a 的启动命令、页面清单、四态实现方式 → 唯一家在 `03-code.md`；`README.md` 只给最短命令。
- 闸门 4 的结论 → 唯一家在 `state.md` 变更日志；`03-code.md` 不再重复"用户已确认"字样。
- 界面截图 → 4a 一套在 `03-code-shots/`，4b 一套在 `03-code-shots/4b/`，两套不互相覆盖（见同步段 5）。

**改旧文件的 diff 确认**：`README.md` 仅改"当前状态"一行并加 1 条说明，其余段落未动；`state.md` 只追加变更日志（1 行）与 frontmatter `updated`。

**链接检查**：`check-links.sh --dir docs/pipeline` → 无断链。

## 同步段 5 — 2026-12-20T23:15+08:00（触发：阶段 4b 完成）

**动作表**

| 动作 | 文件 | 说明 |
|---|---|---|
| 追加 | `docs/pipeline/03-code.md` | 新增 `# 4b · 接真实业务`：目录结构、11 个接口位置、22 条验收标准→实现指针、7 条偏差、验证记录、待办 |
| 新建 | `docs/pipeline/briefs/T-01..T-08.md` | 8 份 ticket 简报（无子代理能力，按 §9 降级为主上下文逐 ticket 执行，但简报仍先落盘） |
| 新建 | `docs/pipeline/03-code-shots/4b/*.png`（18 张） | 4b 真实数据截图：9 页 + 标签筛选/草稿 tab/新建页/登录错误/暗色首页 + 375px 四张 |
| 修改 | `docs/pipeline/state.md` | stage→4b/done、闸门清空、新增 5 条 4b 决策 + 3 条降级、追加 6 条变更日志 |
| 修改 | `README.md` | 状态、命令、目录速览更新到 4b（详见 diff 确认） |

**归家检查**

- 表结构 → 唯一家在 `lib/shared/schema.ts`；文档只在 `03-code.md` 里列字段名，不复述 DDL。
- 接口契约 → 唯一家在 `02-interfaces/rest-api.md`；`03-code.md` 只给"端点 → 实现文件:行"，不复制报文。
- 验收标准 → 唯一家在 `00-requirements.md`；`03-code.md` 的实现指针表按编号引用，不重述验收内容。
- 已知偏差（slug 不转拼音、上传无宽高、loading 边界吞 404 等）→ 唯一家在 `03-code.md`「偏差」小节；`state.md` 只记决策一句话。
- 管理员口令与改密方法 → 唯一家在 `03-code.md` 待办 2；`state.md` 只记"初始口令须改"，不写口令。

**改旧文件的 diff 确认**

- `README.md`：① 状态行 → "阶段 4b 完成（可跑真实博客）"；② 常用命令把 `start:skel` 换成 `build` + `start` 两条，新增 `node scripts/ui-flow.mjs`；③ 目录速览加 `lib/{shared,content,admin}`、`proxy.ts`、`data/`；④ 新增"首次使用"三行（登录、改密、清库）。原有技术栈与文档地图未动。
- `state.md`：frontmatter 三字段、当前阶段两行、4b 决策 5 条、降级 3 条、日志 6 条；历史行未删改。
- `03-code.md`：标题与命令区 3 行改动（`启动命令` 由 `start:skel` 改为 `npm run start`，新增 `分支` 字段），4a 正文与验证记录原样保留，4b 内容为纯追加。

**链接检查**：`check-links.sh --dir docs/pipeline` → 无断链；`check-links.sh --dir .` → 无断链（`03-code-shots/4b/` 与 `briefs/` 引用均指向存在文件）。

## 同步段 6 — 2026-12-20T23:52+08:00（触发：阶段 5 完成）

**动作表**

| 动作 | 文件 | 说明 |
|---|---|---|
| 新建 | `docs/pipeline/04-tests.md` | 测试分层表 + 22 行 AC→用例映射 + 结果记录 + 6 条"为让测试说真话而修" + 未覆盖说明 |
| 新建 | `tests/helpers/server.mjs`、`tests/api.test.mjs`、`tests/unit.test.mjs`、`tests/smoke.mobile.test.mjs` | 临时库 + 真实 `next start` 的接口/页面测试、源码契约测试、375px 冒烟 |
| 修改 | `.env.example` | `ADMIN_PASSWORD_HASH` 占位改为 `\$2b\$12\$REPLACE_WITH_REAL_HASH` 并加一行注释说明 Next 的变量展开 |
| 修改 | `docs/pipeline/state.md` | stage→5/done、新增 3 条阶段 5 决策、追加 4 条变更日志 |

**归家检查**

- 验收标准 → 唯一家在 `00-requirements.md`；`04-tests.md` 只按编号映射到用例，不复述 AC 原文。
- 测试怎么跑 → 唯一家在 `04-tests.md`「运行命令」；`03-code.md` 的测试命令字段与之一致，未另写一份步骤。
- 已知限制（不覆盖范围）→ 唯一家在 `04-tests.md`「未覆盖（有意）」；`state.md` 不重复。

**改旧文件的 diff 确认**

- `.env.example`：仅替换哈希占位行 + 增 1 行注释，其余键值未动。
- `state.md`：frontmatter 两字段、当前阶段一行、阶段 5 决策 3 条、日志 4 条；历史行未删改。

## 同步段 7 — 2026-12-21T00:45+08:00（触发：闸门 5 通过 + 阶段 7 完成）

**动作表**

| 动作 | 文件 | 说明 |
|---|---|---|
| 新建 | `docs/pipeline/06-ops/README.md` | 环境表、脚本清单、危险动作清单（含同意卡状态）、密钥键名表 + 校验方式、泄漏处置五步 |
| 新建 | `docs/pipeline/06-ops/runbook.md` | 快速定位表 + 6 条失败模式（F1 哈希未转义 401 / F2 SQLITE_BUSY / F3 服务没起 / F4 图片 404 / F5 404 被吞成 200 / F6 磁盘满）+ 回滚 + 升级路径 |
| 新建 | `docs/pipeline/06-ops/scripts/{setup,backup,restore,healthcheck,service}.sh` | 部署向导（模板库 + 4 stage，含哈希自动转义）、热备份与轮转、恢复（默认演练）、探活取证、launchd 管理 |
| 新建 | `docs/pipeline/06-ops/alerts/{README.md,watch.sh}` | 告警规则（5 分钟探一次、连续 2 次失败告警）+ 探针脚本 + 故意打偏的验证方法 |
| 修改 | `.gitignore` | 新增 `logs/`、`backups/`、`data.broken-*` 三类运行期产物 |
| 修改 | `docs/pipeline/state.md` | stage→7/done、闸门清空、新增 3 条阶段 7 决策、追加 2 条日志 |
| 修改 | `docs/pipeline/03-code.md` | 追加「闸门 5 反馈修掉的 1 处」（吸顶头部 top:33px 幽灵偏移）与「评审轮修掉的 4 处」 |

**归家检查**

- 运维怎么做 → 唯一家在 `06-ops/README.md`；`runbook.md` 只写「出事了怎么办」，不重复环境说明。
- 失败模式 → 唯一家在 `runbook.md`；`03-code.md` 只记「踩过什么坑、怎么改的」，不回写处置步骤。
- 密钥值 → 任何产物里都没有；`README.md` 只列键名与生成命令。
- 备份策略 → 唯一家在 `06-ops/README.md` 与 `backup.sh` 顶部注释。

**改旧文件的 diff 确认**

- `.gitignore`：仅在末尾追加「运维产物」三行，原有规则未动。
- `state.md`：frontmatter 三字段、当前阶段一行、决策 3 条、日志 2 条；历史行未删改。
- `03-code.md`：两次纯追加（评审轮 4 处、闸门 5 反馈 1 处），4a/4b 正文未动。

## 同步段 8 — 2026-12-21T00:58+08:00（触发：阶段 8 完成 / 收尾）

**动作表**

| 动作 | 文件 | 说明 |
|---|---|---|
| 修改 | `README.md` | 状态行改为「全部阶段完成」；快速开始改为「先跑 setup.sh」；新增测试命令；文档地图补 04/05/06-ops 四行；目录补 backups/ 与 logs/ |
| 修改 | `docs/pipeline/state.md` | stage→8、时间戳；追加 2 条日志 |

**归家检查**

- 「怎么部署」→ 唯一家在 `06-ops/README.md`；`README.md` 只给三条最常用命令并指向它，不复述 stage 细节。
- 「怎么改口令」→ 唯一家在 `06-ops/README.md` 的密钥键名表；`README.md` 改为「跑 setup.sh」，不再写 `node -e` 手搓哈希的步骤（那步骤最容易漏转义）。
- 测试条数（29）→ `04-tests.md` 是唯一事实源，`README.md` 只作一句话提及。

**改旧文件的 diff 确认**

- `README.md`：四段改写（状态行、快速开始、文档地图、常用命令与目录），技术栈、界面一览、端口说明未动。
- `state.md`：frontmatter 两字段、当前阶段一行、日志 2 条；历史行未删改。

**链接检查**：`verify.sh --stage 8 --run` → PASS（`check-links.sh` 无断链）。

## 段 9 · 2026-12-21 交付后反馈②：mermaid 图表支持

| 动作 | 文件 | 说明 |
|---|---|---|
| 新增 | `components/mermaid-renderer.tsx` | 客户端画图组件（动态 import、`data-src` 还原重画、单块错误隔离） |
| 修改 | `lib/shared/markdown.ts` | `extractMermaid()` 抢在高亮之前；`renderMarkdown()` 多返回 `hasMermaid` |
| 修改 | `app/(site)/posts/[slug]/page.tsx`、`components/editor.tsx` | 正文/预览容器加 id 并挂渲染器；预览以 `html` 为 trigger |
| 修改 | `app/globals.css` | `.prose div.mermaid` 容器、未渲染源码态、暗色底、错误红字 |
| 修改 | `lib/shared/http.ts` | `zodFail()` 签名放宽（zod 4.6.7 的 `message` 变可选） |
| 修改 | `tests/api.test.mjs` | 新增 1 条 mermaid 契约用例（30 PASS / 0 FAIL） |
| 修改 | `04-tests.md` | 结果块 29→30，加一句说明新用例不占 22 行 AC 映射 |
| 修改 | `03-code.md` | 追加「交付后反馈③」整节：根因、改法表、两个关键决定、两个坑、复验数据 |
| 修改 | `06-ops/runbook.md` | 快速定位表加一行；新增 F7（三种症状：源码态 / 语法红字 / JS 未执行） |
| 修改 | `state.md` | 追加 2 条日志（mermaid 修复；`.env` 口令被 setup.sh 改掉的排查与恢复） |
| 修改 | `README.md` | 技术栈行补「mermaid 图表由客户端现画」 |

**归家检查**

- 「mermaid 为什么这么实现」→ 唯一家在 `03-code.md` 的「交付后反馈③」；`README.md` 只说一句，不复述管线顺序。
- 「mermaid 不出图怎么查」→ 唯一家在 `06-ops/runbook.md` 的 F7；`03-code.md` 不写排障步骤，只写改动原因。
- 测试条数（30）→ `04-tests.md` 仍是唯一事实源。

**改旧文件的 diff 确认**

- `README.md`：只动技术栈一行的末尾短语，其余段落未改。
- `04-tests.md`：结果块两个数字 + 一句引用块，22 行映射表未动（否则 s5 校验会失败）。
- `runbook.md`：快速定位表插一行、F6 与「回滚」之间插入 F7；F1–F6 正文未改。

**链接检查**：截图以纯路径文本引用（不用 `![]()`），`check-links.sh` 无断链；`verify.sh --stage all --run` → PASS 51 / FAIL 0。

## 段 10 · 2026-12-21 交付后反馈④：后台站点配置

| 动作 | 文件 | 说明 |
|---|---|---|
| 新增 | `lib/content/settings.ts`、`app/api/settings/route.ts`、`app/api/settings/password/route.ts`、`app/admin/settings/page.tsx`、`components/settings-form.tsx` | 配置读写、两个接口、设置页与表单 |
| 修改 | `lib/shared/db.ts` | 增 `settings` 表（key-JSON） |
| 修改 | `lib/admin/auth.ts` | 库内口令优先、JWT 带 `epoch`、新增 `requireAdminPage()` |
| 修改 | 四个后台页 | 首行 `await requireAdminPage()`，让旧会话在改口令后也进不来 |
| 修改 | `app/(site)/{page,about/page}.tsx`、`site-header`、`site-footer`、`app/layout.tsx`、`lib/content/rss.ts` | 全站文案改读配置 |
| 修改 | `02-interfaces/rest-api.md` | 补 `GET/PUT /api/settings`、`POST /api/settings/password` 三节 |
| 修改 | `03-code.md` | 追加「交付后反馈④」：改动表、三个设计取舍、复验数据 |
| 修改 | `04-tests.md` | 结果 30→33；补一句新增 4 条用例覆盖什么 |
| 修改 | `06-ops/runbook.md`、`06-ops/README.md` | 新增 F8（口令忘了怎么退回）；密钥表注明 `.env` 哈希已降级为兜底 |
| 修改 | `README.md` | 状态行改为 10 页 / 33 测试；界面一览加 P10 一行 |
| 修改 | `state.md` | 追加 1 条日志 |

**归家检查**

- 「配置为什么存 JSON」→ `03-code.md` 的取舍 1；接口文档只写字段与校验范围，不解释存储形态。
- 「口令到底用哪份」→ `06-ops/runbook.md` F8 是唯一答案；`06-ops/README.md` 密钥表只加一句指向。
- 「截图放哪」→ `03-code-shots/4b/settings-admin*.png`；`README.md` 界面一览用相对链接指过去。

**改旧文件的 diff 确认**

- `README.md`：状态行一句、界面一览加一行；目录树与命令段落未动。
- `04-tests.md`：结果块数字 + 一句引用块；22 行 AC 映射表未动。
- `rest-api.md`：在 `/api/health` 前插入三节，原有各节顺序与内容未动。

**链接检查**：`verify.sh --stage all --run` → 见下方结果。

## 段 11 · 2026-12-21 交付后反馈⑤：面向使用者的项目文档

| 动作 | 文件 | 说明 |
|---|---|---|
| 新增 | `docs/README.md` | 两层索引（使用文档 vs 构建档案）+「每个事实只有一个家」约定 |
| 新增 | `docs/guide/quickstart.md` | 依赖、`.env`（含哈希转义）、构建启动、首篇文章、目录速览 |
| 新增 | `docs/guide/writing.md` | 支持矩阵、代码块白名单、mermaid 示例与坑、图片、slug/摘要/阅读时长规则、发布自查 |
| 新增 | `docs/guide/admin.md` | 登录会话、文章列表、编辑器字段、站点配置四块、常见操作表 |
| 新增 | `docs/guide/deploy.md` | 目录端口约定、首次部署、换端口/域名与反代、launchd、备份恢复、升级回滚、探活、安全清单 |
| 新增 | `docs/guide/development.md` | 目录与职责、渲染管线两条硬规则、数据模型、接口一览、常见改动路径表、测试分层、五个已踩的坑 |
| 新增 | `docs/faq.md` | 10 条「症状→原因→处置」：401、忘口令、图 404、mermaid、404 变 200、SQLITE_BUSY、413/415、搜索、站点名不生效、端口、磁盘、搬迁 |
| 新增 | `CHANGELOG.md` | v0.1.0 骨架 / v1.0.0 交付 / 交付后 4 处修补 / 已知限制 |
| 修改 | `README.md` | 顶部加「先看哪份文档」入口表；命令区测试条数 29→33；目录树补 `docs/` 与 `CHANGELOG.md` |

**归家检查**

- 「怎么做」→ `docs/guide/*`；「为什么这么定」→ `adr/`、`03-code.md` 取舍；失败模式取证 → `06-ops/runbook.md`，`faq.md` 只写最短路径并指向 runbook 编号，不复制步骤。
- 代码块白名单、5MB/415、标题 200/标签 10×32/摘要 300、阅读时长 350 字每分钟、搜索 30 条、归档 10 条、slug 规则：均以源码为准核对过（`markdown.ts` 的 `LANGS`、`uploads.ts`、`post-input.ts`、`repo.ts`、`slug.ts`），只在使用文档写一次，`03-code.md` 不重复。
- 编辑器**没有** `Ctrl/Cmd+S` 快捷键（骨架期文案残留），`admin.md` 已按实际行为写「不会自动保存」。

**改旧文件的 diff 确认**

- `README.md`：只在「文档地图」前插入一张入口表，命令区与目录树各改 1–3 行；界面一览与状态行未动。
- 使用文档内部链接全部相对路径；`writing.md` 两处写错的相对链接（`faq.md`、`guide/deploy.md`）已修正，图片示例不再写成「感叹号 + 方括号 + 圆括号」的完整语法，以免被链接检查误判为相对链接。

**链接检查**：`check-links.sh --dir docs` 与 `--dir .` 均「无断链」；`verify.sh --stage all --run` 见下条日志。

## 段 12 · 2026-12-21 交付后反馈⑥：代码入库并推送到 GitHub

| 动作 | 文件 | 说明 |
|---|---|---|
| 新增 | `.git`（初个提交 `15b2048`）、remote `origin` | `main` 跟踪 `origin/main`；180 个文件，排除 `node_modules`/`.next`/`data`/`.env`/`logs`/`backups` |
| 修改 | `README.md` | 首段加仓库地址一行 |
| 修改 | `docs/faq.md` | 「忘记改过哪些东西 / 想回滚」由「无 git，靠记录」改写为 `git log/diff/revert/reset`，并注明数据不在 git 内 |
| 修改 | `CHANGELOG.md` | 已知限制末条改为「`data/` 与 `.env` 不进 git」 |
| 修改 | `state.md` | 追加 1 条日志 |

**归家检查**：仓库地址只写在 `README.md` 一处；git 工作流只在 `faq.md` 写一次；「无 git 降级」是历史决定，`05-review.md` 与 `03-code.md` 作为构建档案**不回改**，由本段与 `state.md` 说明现状。

**安全**：提交前扫描过 `$2[aby]$` 哈希、`AUTH_SECRET=`、`sk-` 前缀，命中的都是文档示例与 `.env.example` 占位值；`.env`、`data/blog.db`、`data/uploads/` 均被忽略，未进入历史。

**链接检查**：新增/修改文档不含相对链接新增项；`verify.sh --stage 8 --run` 复跑通过。
