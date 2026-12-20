# 技术选型：个人博客（技术笔记 + 作品集，带网页后台）

> 版本 v1.0 / 2026-12-20 / 状态：待闸门 2 确认

## 决策清单



| 决策项       | 备选方案                                           | 结论                                                                                     | 理由                                                   | ADR      | 后果                                       |
| --------- | ---------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------- | ---------------------------------------- |
| 语言与运行时    | Node 22 / Bun / Deno                           | Node.js 22 LTS + TypeScript 5.9 系                                                      | 本机已装 v22.23.2；原生模块（better-sqlite3）编译最稳；生态最全          | ADR-0001 | 原生模块需随 Node 大版本重编                        |
| 应用框架      | Next.js 16 / Astro+API / Nuxt 4 / Remix        | Next.js 16.5.x App Router（RSC + Route Handlers）                                        | 一套代码同时出 SSR 页面、API、鉴权、RSS，单进程部署                      | ADR-0001 | 约定重、RSC 心智成本；纯静态托管不再可能                   |
| 界面技术栈     | Tailwind v4 + 自建令牌 /shadcn/ CSS Modules / MUI  | Tailwind CSS 4.3.x + 自建 12 个原子组件，无组件库                                                  | 杂志排版靠一次性布局微调，utility 最省；明暗只换变量                       | ADR-0005 | 可访问性（焦点陷阱、aria）要自己写对                     |
| 数据存储      | SQLite / PostgreSQL (Docker) / MySQL / 纯文件     | SQLite（better-sqlite3 13.x）+ Drizzle ORM 0.45.x，WAL                                    | 单文件即备份，零运维；目标规模读性能充裕                                 | ADR-0002 | 单写者串行；写入必须短事务；图片不进库                      |
| 内容模型与渲染   | 存 Markdown / 存 HTML / MDX                      | 存 Markdown；unified 管线 + Shiki 高亮 + rehype-sanitize 收口                                  | 详情页与编辑器预览**同一函数**，一致性由结构保证                           | ADR-0003 | 每次请求渲染（有 LRU 缓存）；sanitize 白名单要放行高亮 class |
| 编辑器形态     | textarea + 分栏 / CodeMirror 6 / Milkdown        | textarea + 左右分栏预览（预览走 `/api/preview`）                                                  | 零额外编辑器依赖，直接复用服务端渲染结果                                 | ADR-0003 | 长文书写体验一般，无行内高亮                           |
| 身份与鉴权     | 自建 bcrypt+jose / NextAuth / Basic Auth         | 单管理员：bcryptjs 哈希 + jose HS256 Cookie（7d，httpOnly）                                      | 无会话表、重启不掉线；两层校验（middleware 粗筛 + 接口 `requireAdmin()`） | ADR-0004 | JWT 无法单条吊销，改密必须轮换 `AUTH_SECRET`          |
| 计算与部署     | 单进程 next start + launchd / Docker / Serverless | 单进程 `next start -p 3000`，launchd 守护，数据集中 `data/`                                       | 备份 = 拷文件；KeepAlive 满足 "崩溃即恢复"                        | ADR-0006 | 绑 macOS；库与图片备份需同一时刻                      |
| 通信与集成     | REST Route Handlers / tRPC / GraphQL           | REST（Route Handlers），无异步消息                                                             | 调用方只有页面自身，引入 schema 层是额外抽象                           | ADR-0001 | 无类型化客户端，靠 Zod 手校验入参                      |
| 搜索实现      | 库内子串匹配 / SQLite FTS5 / Meilisearch             | 库内大小写不敏感子串匹配（`LIKE` + 摘要高亮）                                                            | 100 篇量级下延迟可忽略，不引外部搜索进程                               | ADR-0002 | 中文无分词，长文命中质量一般；扩容再上 FTS5                 |
| 构建与 CI/CD | npm scripts / turbo / CI                       | npm scripts（`dev`/`build`/`start`/`test`/`lint`），无 CI                                  | 本机无 `gh` CLI，单人本地发布；流水线自身承担闸门校验                      | ADR-0007 | 无自动化的远程门禁，靠 `verify.sh --run` 本地把关       |
| 可观测性      | pino NDJSON / OpenTelemetry / 无                | pino 10.x NDJSON → `data/logs/app.log`，请求日志四字段                                         | 单进程下链路追踪无收益；结构化日志够排障                                 | ADR-0006 | 无指标面板，容量问题靠日志推断                          |
| 测试策略      | HTTP 主接缝 / Playwright 全量 / 组件测试                | `node:test` + `fetch` 打真实服务 + 临时库；2 处纯函数单测；1 条 375px smoke（puppeteer-core 驱动本机 Chrome） | 22 条 AC 全部是链路级断言，一条接缝全覆盖                             | ADR-0007 | 套件 20–40s；依赖本机 Chrome 路径                 |

### 锁定版本（2026-12-20 查 npm registry 实际解析结果）



| 包                                                         | 版本                               |
| --------------------------------------------------------- | -------------------------------- |
| next                                                      | 16.5.3                           |
| react / react-dom                                         | 19.3.1                           |
| tailwindcss                                               | 4.3.5                            |
| drizzle-orm                                               | 0.45.4                           |
| better-sqlite3                                            | 13.2.0                           |
| unified / remark-parse / remark-gfm / remark-rehype       | 11.0.5 / 11.0.0 / 4.0.1 / 11.1.2 |
| rehype-slug / rehype-autolink-headings / rehype-stringify | 6.0.0 / 7.1.0 / 10.0.1           |
| shiki                                                     | 4.6.1                            |
| bcryptjs / jose                                           | 3.0.3 / 6.3.1                    |
| pino                                                      | 10.4.0                           |
| puppeteer-core                                            | 26.3.0                           |
| typescript                                                | 5.9 系（Next 16 支持矩阵内，不追 7.x）      |

## 选型依据



* **"网页后台写文章"**（问答第 2 题）→ 必须有常驻服务端与可写存储，直接排除纯静态生成（Hugo/Hexo）与纯静态托管（ADR-0001、ADR-0002）。

* **界面清单 9 页，其中 3 页是后台**（P7/P8/P9）→ 框架必须同时擅长 "读者侧 SSR 页面" 和 "带鉴权的写接口"，这是选 Next 而非 Astro + 分离 API 的决定性理由（ADR-0001）。

* **US3-AC1 代码高亮 / US9-AC3 预览与详情一致** → 渲染必须单点，故定 unified 管线 + 单一 `renderMarkdown`（ADR-0003）。

* **非功能需求 "密码只存哈希 /httpOnly Cookie / 写接口全校验"** → 定 bcrypt + jose + 两层守卫（ADR-0004）。

* **非功能需求 "备份 = 复制一个文件 / 不依赖对象存储 / 崩溃重启即恢复"** → 定 SQLite 单文件 + `data/` 目录集中 + launchd（ADR-0002、ADR-0006）。

* **界面约束 "杂志排版 / 明暗双主题 / 375-768-1280 三档 / 对比度 4.5:1"** → 定 Tailwind v4 令牌化 + 自建原子组件，不引会拖进 SaaS 视觉的组件库（ADR-0005）。

* **非功能需求 "P95 < 300ms @ 100 篇"、US4 搜索、US2 标签筛选** → 子串匹配 + 索引即可，不引外部搜索引擎（ADR-0002）。

* **22 条 AC 均为链路级断言、单人维护** → 单 HTTP 接缝 + `node:test`，不引第二套 runner（ADR-0007）。

* **环境事实**：本机无 `gh` CLI、无 git 仓库 → 不设计 PR 流程与远程 CI，发布即本地构建 + launchd 重启（ADR-0006）。

## 待决项

无。8 项关键取舍均有 ADR，版本已按 registry 实际结果锁定，无占位。

## 风险登记（不阻塞，阶段 4/7 验证）



1. `rehype-sanitize` 默认白名单会剥掉 Shiki 的 `class`/`style`，若不显式放行，US3-AC1 的高亮断言会失败 —— 已在 ADR-0003 标注为实现必验点。

2. `better-sqlite3` 13.x 对 Node 22 的预编译二进制若缺失，首次 `npm install` 会走源码编译（需 Xcode CLT）—— 同意卡里会说明。

3. Tailwind 4 的 CSS-first 配置与多数网络教程（v3）不兼容，实现时以官方 v4 文档为准。