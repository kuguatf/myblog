# 快速开始

目标：本地从 `git clone` 到浏览器里看到自己的第一篇博客，约 5 分钟。

## 0. 你需要

- Node.js **22 及以上**（构建脚本与测试都按 22 验证；`better-sqlite3` 是原生模块，需要能编译或已有预编译包）
- macOS / Linux 均可（本文命令按 macOS 写，Linux 把 `open` 换成 `xdg-open`）
- 一个可用端口：默认 **3100**

## 1. 装依赖

```bash
cd myblog
npm install
```

## 2. 生成 `.env`

```bash
bash docs/pipeline/06-ops/scripts/setup.sh
```

向导会依次问你：管理员账号（默认 `fang`）、口令、站点地址、数据目录，然后：

- 用 bcrypt(cost 12) 生成口令哈希，并**自动把 `$` 转义成 `\$`** 写进 `.env`
- 生成 ≥32 字节的 `AUTH_SECRET`
- 建好 `data/`（SQLite 库与上传图片都在这里）

> 手动写 `.env` 时最容易踩的坑：`ADMIN_PASSWORD_HASH=$2b$12$...` 里的 `$` 会被当作变量展开，登录会**永远 401**。要么交给 `setup.sh`，要么每个 `$` 写成 `\$`。详见 [`faq.md`](../faq.md#登录一直-401口令明明是对的)。

不想跑向导也可以复制模板：

```bash
cp .env.example .env
node -e 'console.log(require("bcryptjs").hashSync("你的口令",12).replace(/\$/g,"\\$"))'
node -e 'console.log(require("crypto").randomBytes(48).toString("base64"))'
# 把两个输出分别填进 ADMIN_PASSWORD_HASH 和 AUTH_SECRET
```

## 3. 构建并启动

```bash
npm run build
npm run start          # http://127.0.0.1:3100
```

开发时用热更新：

```bash
npm run dev            # 同一个端口 3100
```

## 4. 登录、改口令、写第一篇

1. 打开 <http://127.0.0.1:3100/admin/login>，用 `.env` 里的账号口令登录。
2. 先进 **站点配置**（侧栏第三项）把口令改掉——改完库里存哈希，`.env` 那份只当救援通道。
3. 点 **写新文章**：标题必填，路径留空会按标题自动生成（中文标题会得到含中文的 slug，浏览器里是 percent-encoded，可读且能被搜到）。
4. **存草稿** 随便写多少遍都行；**发布** 才会出现在首页、归档、标签页与 RSS。

正文写什么见 [`writing.md`](writing.md)，后台每个按钮见 [`admin.md`](admin.md)。

## 5. 确认一切正常

```bash
curl -s localhost:3100/api/health        # {"status":"ok","db":"ok","uptime":…}
bash docs/pipeline/06-ops/scripts/healthcheck.sh
```

想让它开机自启、崩溃自恢复，见 [`deploy.md`](deploy.md#3-装成开机自启服务launchd)。

## 目录速览

```
app/            路由（(site) 读者侧 / admin 后台 / api 接口 / rss.xml）
components/     页面部件；editor.tsx 与 settings-form.tsx 是后台的两个大件
lib/shared/     渲染管线 markdown.ts、数据库 db.ts、环境变量 env.ts、HTTP 约定 http.ts
lib/content/    读者侧读数据（posts.ts / settings.ts / rss.ts）
lib/admin/      后台写数据（repo.ts / auth.ts / uploads.ts / post-input.ts）
data/           blog.db（WAL）+ uploads/yyyy/mm/<sha256前16位>.<ext>
docs/           本文档 + pipeline/（构建过程档案）
tests/          33 条测试，npm run build 后用 node --test tests/*.test.mjs 跑
```
