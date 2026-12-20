# fang·notes 文档

两层文档，分清用途再进去：

| 你是… | 从哪开始 |
|---|---|
| 想把它跑起来 / 部署到自己的机器 | [快速开始](guide/quickstart.md) → [部署与运维](guide/deploy.md) |
| 要写文章（Markdown 支持什么、怎么画图） | [写作指南](guide/writing.md) |
| 每天用后台发文、改站点信息、改口令 | [后台使用](guide/admin.md) |
| 要改代码（加字段、加页面、调渲染） | [开发指南](guide/development.md) |
| 出问题了，页面打不开 / 登录 401 / 图裂 | [常见问题](faq.md) → `docs/pipeline/06-ops/runbook.md` |
| 想知道某个设计为什么这么定 | `docs/pipeline/adr/` |
| 想追溯它是怎么做出来的（需求→评审→测试） | `docs/pipeline/` |

## 使用文档（本目录）

| 文件 | 内容 |
|---|---|
| [`guide/quickstart.md`](guide/quickstart.md) | 5 分钟本地跑起来：依赖、`.env`、建账号、构建、首篇文章 |
| [`guide/writing.md`](guide/writing.md) | 写作指南：Markdown 支持范围、代码块语言白名单、mermaid 画图、图片、slug 与摘要规则 |
| [`guide/admin.md`](guide/admin.md) | 后台使用：文章列表、编辑器、站点配置四块、口令、会话说明 |
| [`guide/deploy.md`](guide/deploy.md) | 部署与运维：launchd、反向代理、备份恢复、日志、升级与回滚 |
| [`guide/development.md`](guide/development.md) | 开发指南：目录结构、渲染管线、数据模型、接口一览、测试与常见改动路径 |
| [`faq.md`](faq.md) | 常见问题：401、图片 404、mermaid 不出图、404 变 200、SQLITE_BUSY |
| [`../CHANGELOG.md`](../CHANGELOG.md) | 版本与交付后修补记录 |

## 流水线档案（`pipeline/`，只追加不重写）

| 文件 | 内容 |
|---|---|
| `00-requirements.md` | 目标、22 条验收标准、9 个页面清单与四态 |
| `01-selection.md` + `adr/` | 技术选型与 7 份 ADR |
| `02-architecture.md`、`02-interfaces/`、`02-ui/` | 架构、接口契约、界面稿与截图 |
| `03-code.md` | 代码结构、命令、每条 AC 的实现指针、所有交付后修补 |
| `04-tests.md` | 测试分层、AC→用例映射、结果 |
| `05-review.md` | 三轴评审结论与「有据降级」 |
| `06-ops/` | 运维 README、runbook（失败模式 F1–F8）、5 支脚本、告警探针 |
| `07-docs-sync.md`、`state.md` | 文档同步记录、流水线状态 |

> 约定：**每个事实只有一个家**。使用文档讲「怎么做」，pipeline 讲「为什么这么做」；同一件事不写两遍，冲突时以代码与实际运行结果为准，并回来改文档。
