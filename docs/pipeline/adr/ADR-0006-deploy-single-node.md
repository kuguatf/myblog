# ADR-0006: 部署与运行 — 单进程 Node `next start`，数据与图片落本地目录

- 状态：已接受
- 日期：2026-12-20
- 决策者：代理（依据 `00-requirements.md` 已定假设第 5 条，闸门 1 用户已通过）
- 相关阶段：2 / 4a / 7
- 取代/被取代：无

## 背景

运行环境为 macOS 本机（node v22.23.2、npm 10.9.8，无 Docker 常驻需求）。要求：备份 = 复制一个文件、图片不依赖对象存储、崩溃重启即恢复、有请求日志。

## 决策

- 构建 `next build`，运行 `next start -p 3000`（端口可由 `PORT` 覆盖），单进程。
- 运行期可变数据集中在一个目录 `data/`：`data/blog.db`、`data/blog.db-wal`、`data/blog.db-shm`、`data/uploads/<yyyy>/<mm>/<hash>.<ext>`。`data/` 与 `.env.local` 一起排除出版本控制。
- 进程守护首版用 `launchd`（macOS 原生，不引入 PM2 的额外依赖）；Docker 化留到阶段 7 作为可选交付。
- 日志：`pino` 10.x 输出 NDJSON 到 stdout，由 launchd 的 `StandardOutPath` 落到 `data/logs/app.log`；每个请求记 `method / path / status / ms`。
- 备份：`scripts/backup.sh` 用 `sqlite3 .backup`（在线一致性快照）拷 `data/blog.db`，图片目录 `rsync`，产物落 `data/backups/<timestamp>/`。

## 备选方案

- **Docker Compose 部署**：环境一致性好，用户也熟，但本机常驻一个容器编排层对单人博客偏重，且 `better-sqlite3` 原生模块在容器与宿主之间要各编译一份。首版否决，阶段 7 作为可选项补。
- **Vercel 等 Serverless**：SQLite 与本地图片目录不成立，必须换 Postgres + 对象存储，等于推翻 ADR-0002。否决。
- **PM2 守护**：跨平台，但多一个全局依赖与一套 `ecosystem.config.js`，launchd 已够。

## 理由与后果

理由：单进程 + 单数据目录，让"备份/迁移/回滚"都退化成文件操作；launchd 是系统自带，`KeepAlive` 天然满足"崩溃重启即恢复"。

负面后果：绑定 macOS，迁到 Linux 需改守护方式；单进程意味着不能靠多实例分摊负载（本项目不需要）；`data/uploads` 与数据库的备份必须**同一时刻**做，否则会出现"库里有记录、图已丢"的不一致——`backup.sh` 必须先停写或先快照库再 rsync 图，并在 runbook 里写明顺序。

触发重新评估的条件：需要对外公开访问且有并发压力、需要多机部署、或需要 CDN 分发图片。

## 引用

被 `01-selection.md`、`02-architecture.md`（部署与运维）、`03-code.md`（启动/健康检查）、`06-ops/` 引用。
