---
stage: 8
stage_status: done             # in_progress | blocked_on_gate | done
gate: null                     # 1..5，当前等待的闸门；无则 null
updated: 2026-12-21T00:58:00+08:00
branch: null
env_id: client:582478:1264881348397876
env:
  git: false
  git_initial_commit: false
  gh_cli: false
  subagents: false
  local_port: true
backflow:
  edges: {}
  total: 0
---

# 流水线状态

- 当前阶段：8 已完成（文档同步 + 收尾），**流水线全部阶段结束**
- 闸门：无（阶段 4b 没有闸门，自动推进）
- 开始时间：2026-12-20T20:40+08:00
- 更新时间：2026-12-21T00:05+08:00
- 产物路径：`/Users/fang/Documents/Dev/myblog/docs/pipeline/`
- 界面稿预览：`http://127.0.0.1:8080/pages/P1-home.html`（`python3 -m http.server 8080` 于 `docs/pipeline/02-ui/`）
- 运行地址：`http://127.0.0.1:3100`（`npm run build && npm run start`；`/api/health` 返回 `{status:"ok",db:"ok",uptime}`）
- 管理员登录：用户 `fang`，初始口令 `changeme123`（交付前须改，改法见 `03-code.md` 待办 2）

## 已定决策

- [阶段 0] 流水线目录定为 `docs/pipeline/`，项目根 `/Users/fang/Documents/Dev/myblog`（空目录，全新项目）
- [阶段 1] 定位：技术笔记 + 作品集；内容通过网页后台维护（需登录 + 数据库 + 编辑器）
- [阶段 1] 首版功能全集：列表+详情、标签与归档、关于/友链、RSS + 站内搜索
- [阶段 1] 视觉：杂志排版（大标题 + 大图 + 编辑感），明暗双主题，响应式
- [阶段 1] 测试接缝：单条 HTTP 接缝 + 2 处纯函数单测 + 1 条 375px smoke
- [阶段 2] 框架 Next.js 16.5 + TS —— ADR-0001
- [阶段 2] 存储 SQLite + Drizzle —— ADR-0002
- [阶段 2] 正文 Markdown + unified/Shiki 单管线；编辑器 textarea + 分栏预览 —— ADR-0003
- [阶段 2] 鉴权 bcryptjs + jose Cookie，两层守卫 —— ADR-0004
- [阶段 2] 界面 Tailwind v4 + 自建令牌，无组件库 —— ADR-0005
- [阶段 2] 部署单进程 next start + launchd，数据集中 data/ —— ADR-0006
- [阶段 2] 测试 node:test HTTP 接缝 + puppeteer-core 驱动的 1 条 smoke —— ADR-0007
- [阶段 3] 架构风格：模块化单体（content / admin / shared 三模块，依赖单向）—— 用户问答确认
- [阶段 3] 首页版式：全宽主视觉 + 大标题压图 + 不对称双栏（1fr + 316px）—— 用户问答确认
- [阶段 3] 不保留文章修订历史（改一次覆盖原文，靠备份兜底）—— 用户问答确认
- [阶段 3] 读者侧页面为 RSC 直读 `lib/content`，不经过自家 HTTP API；只有后台与预览走 `/api/*`
- [阶段 3] 9 页界面稿落地于 `02-ui/pages/P1..P9`，页数 = 需求界面清单行数
- [阶段 4a] 端口统一 3100；`start:skel` = `next build && next start -p 3100`；校验时用 `VERIFY_WAIT=120`
- [阶段 4a] 四态由 `?state=ok|empty|loading|error` 驱动，页面根元素 `data-state`，顶部演示状态条负责切换（4b 删除）
- [阶段 4a] 假数据集中 `lib/fixtures/content.ts`；页面结构按 `02-ui` 照抄，不写业务逻辑
- [阶段 4b] 闸门 4 通过后接真实业务：SQLite(better-sqlite3) + 自建 JWT Cookie + unified/Shiki 管线，11 个接口落地
- [阶段 4b] 查询层改用 better-sqlite3 prepared statement，drizzle 仅保留 `schema.ts` 表定义（0.45 的 join 类型过严）
- [阶段 4b] `middleware.ts` 改名 `proxy.ts`（Next 16.5 新文件约定）
- [阶段 4b] 归档页年份筛选由禁用 select 改为 URL 驱动的 chip；新增 `year+month` 过滤以覆盖 US2-AC3
- [阶段 4b] 删除 `(site)/loading.tsx`：loading 边界会把 `notFound()` 的 404 吞成 200，优先保证 US3-AC2
- [阶段 5] 测试命令 `node --test tests/*.test.mjs`（Node 22.23 下 `node --test tests/` 会把目录当模块，不可用）
- [阶段 5] 接口/页面测试用临时 `DATA_DIR` + 随机端口 spawn `next start`，不 mock 数据库、不污染 `data/blog.db`
- [阶段 5] 375px smoke 用 `puppeteer-core` 驱动系统 Chrome，无 Chrome 时整套 skip 而非失败
- [阶段 6] 闸门 5 通过；评审阻塞项当场修（登录两态、上一篇/下一篇、上传走 env()、文章 schema 收敛）
- [阶段 7] 运维脚本放 `docs/pipeline/06-ops/scripts/`：setup（向导）/ backup / restore / healthcheck / service（launchd）
- [阶段 7] 备份用 SQLite `.backup` 而非 `cp`：WAL 未 checkpoint 的页也会被带走，避免「恢复后少最新几笔」的假成功
- [阶段 7] 告警只有一条：launchd 每 300 秒跑 `healthcheck.sh --quiet`，连续 2 次失败写 `logs/alerts.log` + 通知中心

## 开放问题

（无，已在需求中转为"已定假设"，待闸门 1 一次否决）

## 回流记录

（暂无）

## 降级与偏差

- 无 git 仓库：阶段 4 起按 CONTRACTS §9 用目录副本 + `briefs/` 记录改动，阶段 6 用 tar 快照 diff，并标记"无版本控制，评审覆盖度降低"。阶段 4a 前确认是否 `git init`。
- 无 `gh` CLI：不建 PR，改为 `patches/` 输出。
- 无子代理能力：阶段 4a/4b/5/6 由主上下文执行，每 ticket 单独一轮、简报先落盘 `briefs/T-xx.md`。
- 项目根变更：会话中途用户把项目目录改为 `/Users/fang/Documents/Dev/myblog`，流水线轨道整体从旧聊天目录复制迁移到此并删除旧副本，`00-requirements.md` 内容未改（哈希未变）。
- 阶段 4a 装了 npm 依赖（next/react/tailwind 等 52 个包），并在用户"完全访问"模式下执行；未执行 `git init`，4b 前需确认。
- `next build` 自动改写了 `tsconfig.json`（`jsx: react-jsx`、`include` 增加 `.next/dev/types`），属框架强制项，已在 `03-code.md` 记录。
- 4a 额外装了 `puppeteer-core`（devDependency）用于截图与后续 375px smoke（ADR-0007 本来就要）。
- 4b 装了 111 个包（better-sqlite3 / drizzle-orm / bcryptjs / jose / zod / unified / rehype-* / shiki），并写了 `.env`（含管理员口令哈希与 `AUTH_SECRET`）。用户已在「完全访问」模式下明示不要逐次出同意卡，故未出卡；`.env` 未进对话，`.gitignore` 已忽略。
- 用户提出过是否 `git init` 建 `pipeline/blog-v1`，未被回答；本轮按"不建 git"继续，阶段 4b 的 `分支` 字段按 §9 标注为降级。
- 阶段 5 若仍未建 git，阶段 6 评审用 tar 快照 diff。

## 变更日志（只追加）

- 2026-12-20T20:40+08:00 流水线创建（by: agent）
- 2026-12-20T20:45+08:00 环境探测完成：node v22.23.2 / npm 10.9.8 / python 3.14.7 / git 2.54.0；无 git 仓库、无 gh CLI；端口 3000 空闲（by: agent）
- 2026-12-20T20:52+08:00 阶段 1 完成，`verify.sh --stage 1` PASS 6 / FAIL 0；等待闸门 1（by: agent）
- 2026-12-20T21:00+08:00 闸门 1 通过，用户回复"通过"，需求 + 界面清单 + 6 条默认假设全部采纳（by: user）
- 2026-12-20T21:03+08:00 项目根改为 `/Users/fang/Documents/Dev/myblog`，流水线轨道迁移完成（by: agent）
- 2026-12-20T21:05+08:00 进入阶段 2（技术选型），开始问答（by: agent）
- 2026-12-20T21:09+08:00 阶段 2 问答一轮完成，4 项推荐方案全部采纳（框架/数据库/样式/编辑器）（by: user）
- 2026-12-20T21:14+08:00 阶段 2 完成，`verify.sh --stage 2` PASS 5 / FAIL 0；产出 01-selection.md + ADR-0001..0007（by: agent）
- 2026-12-20T21:15+08:00 阶段 8 追加同步段 1（触发闸门 1），`verify.sh --stage 8 --run` PASS 3 / FAIL 0（by: agent）
- 2026-12-20T21:20+08:00 闸门 2 通过，用户回复"继续"；ADR-0001..0007 全部采纳（by: user）
- 2026-12-20T21:24+08:00 阶段 3 问答一轮完成：模块化单体 / 全宽大图不对称双栏 / 不保留修订历史，均采纳推荐（by: user）
- 2026-12-20T21:38+08:00 阶段 3 完成，`verify.sh --stage 3` PASS 9 / FAIL 0；产出 02-architecture.md、02-interfaces/2 文件、02-ui/9 页 + states.md（by: agent）
- 2026-12-20T21:40+08:00 9 页界面稿以 `python3 -m http.server 8080` 起本地预览，全部 200；用 headless Chrome 抽检 P1/P2/P5/P7/P8/P9，修正 P9 状态条样式缺陷与 P1 反引号显示（by: agent）
- 2026-12-20T21:41+08:00 阶段 8 追加同步段 2（触发闸门 2），链接检查无断链（by: agent）
- 2026-12-20T21:43+08:00 闸门 3 通过，用户回复"通过，继续"；架构/接口/界面稿全部采纳（by: user）
- 2026-12-20T21:44+08:00 阶段 8 追加同步段 3（触发闸门 3）（by: agent）
- 2026-12-20T21:50+08:00 进入阶段 4a：写工程配置 + `app/` 路由骨架 + `components/` + `lib/fixtures`（by: agent）
- 2026-12-20T21:58+08:00 `npm install` 完成（52 包），`next build` 通过，`next start -p 3100` 起服务，9 个路由全部 200，`/api/health` 200（by: agent）
- 2026-12-20T22:10+08:00 截图自检修缺陷 3 处：后台表格 tag 单元格被 `.tags` 网格类污染、Tailwind preflight 清掉正文列表符号、375px 下 hero 内层丢左右内边距与正文/表格横向溢出（by: agent）
- 2026-12-20T22:20+08:00 阶段 4a 完成，`verify.sh --stage 4a --run` PASS 6 / FAIL 0（健康检查 200）；15 张截图存 `03-code-shots/`；等待闸门 4（by: agent）
- 2026-12-20T22:45+08:00 闸门 4 通过，用户回复"通过，继续"；界面骨架验收，进入 4b（by: user）
- 2026-12-20T22:50+08:00 阶段 8 追加同步段 4（触发闸门 4）（by: agent）
- 2026-12-20T23:00+08:00 4b 依赖安装完成（111 包）+ `.env` 生成；建库建表，11 个接口落地（by: agent）
- 2026-12-20T23:05+08:00 修 5 个构建/运行期缺陷：hast-util-to-string 具名导出、`friends.length` 字面量、drizzle join 类型、mdast/hast Root、`SQLITE_BUSY`（先 busy_timeout 再 WAL）（by: agent）
- 2026-12-20T23:08+08:00 登录 401 排障：Next 的 env 变量展开吃掉 bcrypt 哈希里的 `$`，改为 `\$` 转义后登录成功（by: agent）
- 2026-12-20T23:12+08:00 `node scripts/ui-flow.mjs` 11 PASS / 0 FAIL（登录→写→存草稿→发布→前台可见→搜索→退出）（by: agent）
- 2026-12-20T23:14+08:00 阶段 4b 完成，`verify.sh --stage 4b --run` PASS 5 / FAIL 0（构建真实执行）；18 张截图存 `03-code-shots/4b/`（by: agent）
- 2026-12-20T23:30+08:00 阶段 5 首个可执行版本：3 个测试文件 + `tests/helpers/server.mjs`，首轮 22 PASS / 13 FAIL（by: agent）
- 2026-12-20T23:40+08:00 逐条定位 13 个失败：FormData 被强加 JSON content-type、React 文本注释切断断言、`<mark>` 切断标题、`createPost` 默认 published 与 `?status=draft` 冲突、smoke 未登录、`.env.example` 未转义（by: agent）
- 2026-12-20T23:48+08:00 修完重跑全绿：29 PASS / 0 FAIL；新建 `04-tests.md`（22 行覆盖映射 + 6 条修复记录 + 未覆盖说明）（by: agent）
- 2026-12-20T23:52+08:00 阶段 5 完成，`verify.sh --stage 5 --run` PASS 5 / FAIL 0（真实执行测试命令）（by: agent）
- 2026-12-21T00:00+08:00 阶段 6 三轴评审完成：标准 5 条 / 规格 5 条 / 界面 8 条；4 条阻塞项（登录两态、详情上一篇下一篇、上传绕过 env、schema 重复）当场修掉并复验（by: agent）
- 2026-12-21T00:05+08:00 阶段 6 完成，`verify.sh --stage 6` PASS 4 / FAIL 0；进入闸门 5（by: agent）
- 2026-12-21T00:25+08:00 闸门 5 反馈：吸顶头部 `top: 33px` 是 4a 演示状态条的遗留偏移，滚动时上方漏内容；改为贴顶（含后台侧栏、锚点偏移、目录偏移），1280/375 两档实测 top=0（by: user 发现 / agent 修）
- 2026-12-21T00:40+08:00 阶段 7 完成：`06-ops/{README.md,runbook.md,scripts/×5,alerts/}`；实跑 healthcheck 200、backup 校验 ok、restore --check 演练通过、告警连续 2 次失败触发 ALERT 与 RECOVERED（by: agent）
- 2026-12-21T00:45+08:00 阶段 7 校验 `verify.sh --stage 7 --run` PASS 8 / FAIL 0（5 支脚本 `bash -n` 全过）（by: agent）
- 2026-12-21T00:52+08:00 阶段 8：README 重写到最终态（setup.sh 入口、测试/评审/运维文档入口、备份目录说明），追加同步段 7（by: agent）
- 2026-12-21T00:58+08:00 全阶段终检 `verify.sh --stage all --run`：PASS 51 / FAIL 0（构建 + 29 条测试 + 5 支脚本语法 + 链接检查全部真实执行）（by: agent）
- 2026-12-21T01:30+08:00 交付后反馈②：正文 mermaid 围栏不出图（被 Shiki 垫成纯文本）。新增 `components/mermaid-renderer.tsx` + `extractMermaid()`（抢在高亮之前），详情页与编辑器预览共用；30 条测试全绿，1280/暗色/375 三档实拍确认（by: user 发现 / agent 修）
- 2026-12-21T01:40+08:00 顺带发现：阶段 7 验证 `setup.sh` 时它写的是真实 `.env`，把管理员口令哈希换成了临时口令，导致登录一直 401、测试 24 条被取消。已按 `changeme123` 重建哈希（转义 `$`）并复验登录 200（by: agent）
- 2026-12-21T02:30+08:00 交付后反馈③：后台新增 `/admin/settings` 站点配置（站点信息 / 页脚 / 关于页 / 后台口令），数据落 `settings` 表；口令改为「库内哈希优先 + `.env` 兜底」，JWT 带 `sessionEpoch`，改口令即踢掉旧会话（页面层 `requireAdminPage()`，因 proxy 读不了 SQLite）；33 条测试全绿（by: user 要求 / agent 实现）
- 2026-12-21T03:30+08:00 交付后反馈⑤：补齐面向使用者的项目文档——`docs/README.md`（两层索引）+ `docs/guide/{quickstart,writing,admin,deploy,development}.md` + `docs/faq.md` + 根 `CHANGELOG.md`；README 加「先看哪份文档」入口表；`writing.md` 两处相对链接写错、图片示例被链接检查误判，已修；`check-links.sh --dir docs` 与 `--dir .` 均无断链（by: user 要求 / agent 编写）
- 2026-12-21T04:10+08:00 代码纳入版本管理：`git init -b main` + 首个提交 `15b2048`，推送到 <https://github.com/kuguatf/myblog>（public）；`.gitignore` 已排除 `node_modules`/`.next`/`data`/`.env`/`logs`/`backups`；此前的「无 git 降级」说明与 FAQ 已同步改为 git 工作流（by: user 要求 / agent 执行）
