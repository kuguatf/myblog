# ADR-0001: 应用框架选用 Next.js 16 App Router

- 状态：已接受
- 日期：2026-12-20
- 决策者：用户（闸门 2 前问答确认）
- 相关阶段：2 / 3 / 4a / 4b
- 取代/被取代：无

## 背景

需求要求同一站点同时提供：读者侧服务端渲染页面（首屏 LCP < 2.5s、SEO、`/rss.xml`）、需要鉴权与数据库写入的后台、图片上传、以及后端 API（`00-requirements.md` 非功能需求与界面清单 P1–P9）。一个人维护，不能接受"前端一个服务 + 后端一个服务"的双份部署与双份日志。

## 决策

采用 Next.js 16.5.x（App Router）+ React 19.3.x + TypeScript 5.9 系，Node.js 22 运行时。页面走 Server Components 直读数据库，写操作用 Route Handlers（`app/api/**/route.ts`），`/rss.xml` 用 Route Handler 输出 XML。

## 备选方案

- **Astro 5 + 独立 Node API**：读者侧产物最轻，但后台登录、编辑器、上传、写接口得另起一个服务，形成两个进程两套部署与两处错误处理。否决：为一个单人博客付出双份运维。
- **Nuxt 4 + Nitro**：能力对齐，但生态与组件偏向 Vue，团队/作者没有存量积累。否决。
- **Remix / React Router 7**：模型干净，但 RSS 与静态资源约定不如 Next 直接，社区排障资料少。否决。

## 理由与后果

理由：一套代码同时覆盖 SSR 页面、API、鉴权中间件与构建；Server Components 天然贴合"直读 SQLite"的读多写少模型，不需要额外数据层 API；`next build` + `next start` 是单进程，符合非功能需求"进程崩溃重启即恢复"。

负面后果：框架自带约定较重，升级 Next 大版本可能牵动路由与缓存语义；RSC 心智成本存在（预览区必须显式挂客户端组件）。

触发重新评估的条件：站点需要部署到纯静态托管（无 Node 进程），或首屏 LCP 在真实网络下持续超过 2.5s 且无法通过缓存改善。

## 引用

被 `01-selection.md`、`02-architecture.md`、`03-code.md` 引用。
