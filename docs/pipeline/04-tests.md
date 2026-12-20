# 04 · 测试

- 运行命令：node --test tests/*.test.mjs
- 需要先构建：`npm run build`（测试用 `next start` 起真实服务，不是 dev server）
- 依赖：Node 22+（内置 `node:test`、`fetch`、`FormData`）；375px 冒烟用系统 Chrome（`puppeteer-core`），找不到时该套用例自动 skip，不计失败

## 测试分层

| 层 | 文件 | 做法 | 不做什么 |
| --- | --- | --- | --- |
| 接口/页面 | `tests/api.test.mjs` | 临时 `DATA_DIR`（`mkdtempSync`）+ 随机空闲端口，spawn `next start` 起真实进程，轮询 `/api/health` 就绪；用 `fetch` 打真实 HTTP，断言状态码与 HTML/JSON | 不 mock 数据库，不 stub 渲染管线 |
| 源码契约 | `tests/unit.test.mjs` | 读源文件文本断言关键约束（`.env` 转义、sanitize 前缀、管线顺序、上传白名单） | 不做单元级 mock 测试，避免测实现细节 |
| 界面冒烟 | `tests/smoke.mobile.test.mjs` | Chrome + `puppeteer-core`，375×812 视口量 `scrollWidth`、正文宽度、代码块溢出 | 不做多浏览器矩阵，不做视觉回归 |

测试全部跑在临时目录与临时库上，不会碰 `data/blog.db`；服务退出时删临时目录、杀进程。

## 覆盖映射

| AC | 层 | 用例 | 断言要点 |
| --- | --- | --- | --- |
| US1-AC1 | 接口 | `US1-AC1 空库时首页 200 且显示空态文案` | `/` 返回 200；站点标题与副标题在 HTML 中；空库显示空态文案而非报错 |
| US1-AC2 | 接口 | `US1-AC2 最新区最多 6 篇、按发布时间倒序、带日期/摘要/标签` | 连建 8 篇后首屏只出现 6 篇；顺序为倒序；每篇带日期、摘要与标签，标题链到 `/posts/<slug>` |
| US2-AC1 | 接口 | `US2-AC1 每页 10 篇，第 2 页与第 1 页不重复` | 第 1 页 <h3> 恰好 10 条；第 2 页非空；两页标题交集为空；页面有分页器 |
| US2-AC2 | 接口 | `US2-AC2 标签过滤只返回该标签；不存在的标签 200 + 空态` | `?tag=` 只出该标签文章；不存在的标签仍是 200 且有空态，不 500 |
| US2-AC3 | 接口 | `US2-AC3 年 + 月过滤结果与库一致` | `?year=&month=` 命中条数与同条件的库查询一致 |
| US3-AC1 | 接口 | `US3-AC1 正文渲染、代码块带 shiki、标题为 h1` | 200；Markdown 已转 HTML；`<h1>` 为标题；代码块带 `shiki` 主题样式 |
| US3-AC2 | 接口 | `US3-AC2 草稿与不存在的 slug 都返回 404` | 草稿 slug 与随机 slug 都是 404 状态码（而非 200 空页），不是 500 |
| US3-AC3 | 接口 | `US3-AC3 目录锚点与正文 id 对齐，且有返回列表链接` | TOC 里每个 `#id` 在正文都能找到同名 id；页内有回列表链接 |
| US4-AC1 | 接口 | `US4-AC1 命中已发布文章并高亮关键词` | `?q=WAL` 返回 200，结果里出现 `<mark>WAL</mark>`，标题可见 |
| US4-AC2 | 接口 | `US4-AC2 空关键词 200 且提示输入` | `?q=%20` 返回 200 且提示「输入关键词开始搜索」 |
| US5-AC1 | 接口 | `US5-AC1 合法 RSS 2.0，≤20 条，带 pubDate` | Content-Type 为 `application/rss+xml`；`<item>` 数 1–20；每条含 title/link/pubDate/description |
| US6-AC1 | 接口 | `US6-AC1 展示作者、社交链接与友链` | 200；作者名与简介段落；社交外链；友链区块渲染（无友链时走空态分支） |
| US7-AC1 | 界面 | `首页无横向溢出` + `详情页无横向溢出，正文 ≤760px，图片自适应` | 375px 下 `scrollWidth - innerWidth ≤ 1`；`.prose` 宽度 ≤ 760px 且 `max-width: 760px`；长代码块横向滚动而不撑破 |
| US8-AC1 | 接口 | `US8-AC1 未登录访问 /admin 跳登录页` | 未带 Cookie 访问 `/admin` 与 `/admin/posts/new` 均 302 到 `/admin/login` |
| US8-AC2 | 接口 | `US8-AC2 错口令 401 且不回显；对口令建立会话` | 错口令 401 且错误信息为「账号或密码不正确」、响应不含口令原文；对口令 200 并下发 `session` Cookie |
| US8-AC3 | 接口 | `US8-AC3 登录后 /admin 列出含草稿的全部文章` | 登录后 `/admin` 200 且包含草稿标题；未登录响应体不含文章标题 |
| US9-AC1 | 接口 | `US9-AC1 建文章；slug 留空则按标题生成且唯一` | 201；slug 留空时由标题生成；同标题再建一次自动追加序号，两条 slug 不同 |
| US9-AC2 | 接口 | `US9-AC2 上传图片返回可访问 URL；非图片 415` | FormData 上传 PNG 得 201 与 `/uploads/...` URL，该 URL 可访问；上传 `.txt` 得 415 |
| US9-AC3 | 接口 | `US9-AC3 预览与详情页用同一渲染管线（输出一致）` | `/api/preview` 与详情页正文片段做归一化后一致，证明同一渲染管线 |
| US10-AC1 | 接口 | `US10-AC1 首次发布写 publishedAt，之后再保存不覆盖` | 草稿 publishing 后 `publishedAt` 有值；二次保存后该值不变 |
| US10-AC2 | 接口 | `US10-AC2 删除后 slug 404、列表不出现` | 删除后该 slug 访问 404；归档页不再出现该标题 |
| US10-AC3 | 接口 | `US10-AC3 重复 slug 创建返回 409 且不产生第二条` | 重复 slug 409 且提示「slug 已存在」；列表中该 slug 只有 1 条 |

## 测试结果（2026-12-20）

```
$ npm run build && node --test tests/*.test.mjs
# tests 33
# pass 33
# fail 0
# skipped 0
# cancelled 0
```

> 2026-12-21 追加 4 条（站点配置）：未登录读配置 401；PUT 改站名后首页/关于页/RSS 同步变化、非法友链 400、未传字段保持原值；改口令三态（当前口令错 401 / 新口令过短 400 / 成功后旧口令与旧 Cookie 双双失效、新口令可登录）。它们覆盖的是交付后新增的能力，同样不占 22 行 AC 映射。
>
> 2026-12-21 追加 1 条（mermaid）：`api.test.mjs` 的「mermaid 围栏会变成待渲染容器，源码原文保留在 data-src」——断言围栏被转成 `<div class="mermaid" data-src="…">`、不再出现 `language-mermaid`、前后正文仍在。它守的是渲染管线契约，不是 AC，所以不占上面 22 行映射。

## 本轮为让测试说真话而修的 6 处

1. **上传 400**：测试 helper 给所有带 body 的请求补 `content-type: application/json`，FormData 的 boundary 被覆盖。改为 `body instanceof FormData` 时交给 fetch 自己带。
2. **分页断言误判**：React 会把文本拆成 `第 <!-- -->1<!-- --> 页`，断言从「`第 1 页` 文本」改为「页面存在 `class="pager"` 且两页不重复」——后者才是 AC 的实质。
3. **高亮断言误判**：标题里 `<mark>WAL</mark>` 会把「WAL 与备份」切断，改为断言未被切碎的后半段 `与备份` 与 `<mark>WAL</mark>` 两段。
4. **草稿不在列表**：`createPost` 默认建 published，用例却查 `?status=draft`。改为不带状态过滤查全量，断言「该 slug 只有 1 条」。
5. **375px 冒烟 401**：smoke 的 `before()` 忘了先 `srv.login()`，建测试文章被拒。补上登录。
6. **`.env.example` 触发恒失败断言**：占位仍是未转义的 `$2b$12$....`，与实际踩过的坑矛盾。改为 `\$2b\$12\$REPLACE_WITH_REAL_HASH` 并加一行注释说明 Next 的变量展开。

## 未覆盖（有意）

- **邮件订阅、评论、全文检索排序、图片自动生成尺寸**：不在首版范围（见 `00-requirements.md` 非目标）。
- **Safari/Firefox 实机**：只用 Chrome 量了 375px；CSS 只用了 `clamp`、`grid`、自定义属性，兼容风险低。
- **并发写库竞争**：单进程 + WAL + `busy_timeout`，未做压测；个人博客量级下不构成风险。
