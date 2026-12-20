# ADR-0003: 正文存 Markdown，统一渲染管线 + Shiki 高亮；编辑器用 textarea + 分栏预览

- 状态：已接受
- 日期：2026-12-20
- 决策者：用户（Markdown 编辑器选项确认）；渲染管线由代理决定
- 相关阶段：2 / 3 / 4b / 5
- 取代/被取代：无

## 背景

验收标准同时要求：详情页正文渲染为 HTML 且代码高亮可横向滚动（US3-AC1）、编辑器实时预览"渲染结果与详情页一致（同一渲染管线）"（US9-AC3）、渲染禁用原始 HTML 注入（非功能需求"安全"）。正文必须可移植、可 diff、可离线备份。

## 决策

- 正文以 **Markdown 文本**存库（`posts.content`），不存渲染后 HTML——避免渲染器升级后库内是旧结果。
- 渲染管线固定为：`remark-parse` → `remark-gfm` → `remark-rehype` → `rehype-slug` → `rehype-autolink-headings` → `rehype-shiki`（`shiki` 4.x，主题随明暗切换）→ `rehype-sanitize` → `rehype-stringify`。
- 预览与详情共用 `lib/markdown.ts` 单一函数 `renderMarkdown(md): {html, headings}`，`headings` 供详情页目录（US3-AC3）使用。
- 编辑器为 **textarea + 左右分栏预览**，预览在客户端调用同一 API 端点 `/api/preview`（服务端同一管线），不做第二套前端渲染。

## 备选方案

- **CodeMirror 6 编辑器**：写长文体验更好，但引入编辑器状态管理与主题同步工作量，且不改变"渲染一致性"这个核心约束。首版否决，作为体验增强项。
- **Milkdown 所见即所得**：富文本手感，但 Markdown ↔ 富文本互转易丢格式（表格、脚注、代码块语言标注）。否决。
- **存 HTML 到库**：查询即用，但重渲染要全库回填，且 XSS 面更大。否决。
- **客户端 `react-markdown` 双管线**：预览与详情易漂移，直接违反 US9-AC3。否决。

## 理由与后果

理由：一条管线两处调用，"一致"由结构保证而不是靠对比测试兜；`rehype-sanitize` 收口在最后一步，是唯一的信任边界；Shiki 在构建/请求时把代码块转成带内联样式的 HTML，无需客户端 JS。

负面后果：每次请求渲染一次（有内存 LRU 缓存，键为正文哈希）；Shiki 首次加载语法与主题有约百毫秒级开销，需在首次请求预热；`rehype-sanitize` 的白名单要显式放行 `className`，否则高亮样式被剥离——这是实现时必须验证的点。

触发重新评估的条件：需要所见即所得编辑、或需要 MDX（正文内嵌 React 组件）。

## 引用

被 `01-selection.md`、`02-interfaces/`（`/api/preview`）、`03-code.md`、`04-tests.md`（渲染一致性用例）引用。
