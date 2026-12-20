// HTTP 接缝测试：所有用例打真实 next start（临时库、随机端口）。
// 覆盖 US1–US6、US8–US10 的验收标准（US7 的 375px 在 smoke.mobile.test.mjs）。
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startServer, createPost } from "./helpers/server.mjs";

let srv;

before(async () => {
  srv = await startServer();
  // 后续用例要建文章，先拿会话；US1-AC1 的空库断言仍成立（登录不写文章）
  const res = await srv.login();
  assert.equal(res.status, 200);
});

after(async () => {
  await srv?.stop();
});

const text = async (pathname) => {
  const res = await srv.api(pathname);
  return { status: res.status, body: await res.text() };
};

describe("US1 首页", () => {
  it("US1-AC1 空库时首页 200 且显示空态文案", async () => {
    const { status, body } = await text("/");
    assert.equal(status, 200);
    assert.match(body, /fang\s*·\s*notes/);
    assert.match(body, /还没有文章/);
    assert.match(body, /hero/);
  });

  it("US1-AC2 最新区最多 6 篇、按发布时间倒序、带日期/摘要/标签", async () => {
    for (let i = 1; i <= 8; i++) {
      await createPost(srv.api, { title: `首页排序 ${i}`, tags: ["排序"] });
      await new Promise((r) => setTimeout(r, 15));
    }
    const { body } = await text("/");
    const titles = [...body.matchAll(/<h3><a href="\/posts\/[^"]*">([^<]+)<\/a><\/h3>/g)].map((m) => m[1]);
    assert.equal(titles.length, 6, "首页最多 6 篇");
    assert.equal(titles[0], "首页排序 8", "最新的排最前");
    assert.ok(body.includes("排序") || body.includes("#排序"), "标签可见");
  });
});

describe("US2 归档", () => {
  it("US2-AC1 每页 10 篇，第 2 页与第 1 页不重复", async () => {
    for (let i = 9; i <= 12; i++) {
      await createPost(srv.api, { title: `分页文章 ${i}`, tags: ["分页"] });
      await new Promise((r) => setTimeout(r, 15));
    }
    const p1 = await text("/posts");
    const p2 = await text("/posts?page=2");
    const t1 = [...p1.body.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
    const t2 = [...p2.body.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
    assert.equal(t1.length, 10);
    assert.ok(t2.length > 0);
    assert.equal(t1.filter((t) => t2.includes(t)).length, 0, "两页不重复");
    assert.match(p1.body, /class="pager"/, "有分页器");
  });

  it("US2-AC2 标签过滤只返回该标签；不存在的标签 200 + 空态", async () => {
    await createPost(srv.api, { title: "只有 SQLite 标签", tags: ["SQLite"] });
    const hit = await text("/posts?tag=SQLite");
    assert.equal(hit.status, 200);
    assert.match(hit.body, /只有 SQLite 标签/);
    assert.ok(!hit.body.includes("分页文章 9"), "别的标签不该出现");

    const miss = await text("/posts?tag=%E4%B8%8D%E5%AD%98%E5%9C%A8");
    assert.equal(miss.status, 200);
    assert.match(miss.body, /这个筛选下没有文章/);
  });

  it("US2-AC3 年 + 月过滤结果与库一致", async () => {
    const y = new Date().getFullYear();
    const m = new Date().getMonth() + 1;
    const hit = await text(`/posts?year=${y}&month=${m}`);
    assert.match(hit.body, /分页文章 12/);

    const otherMonth = m === 1 ? 2 : 1;
    const miss = await text(`/posts?year=${y}&month=${String(otherMonth).padStart(2, "0")}`);
    assert.match(miss.body, /这个筛选下没有文章/);
  });
});

describe("US3 详情", () => {
  it("US3-AC1 正文渲染、代码块带 shiki、标题为 h1", async () => {
    const post = await createPost(srv.api, {
      title: "详情页渲染",
      tags: ["渲染"],
      content: "## 第一节\n\n正文一段。\n\n```ts\nconst a = 1;\n```\n\n| 列 | 值 |\n| --- | --- |\n| a | 1 |\n",
    });
    const { status, body } = await text(`/posts/${encodeURIComponent(post.slug)}`);
    assert.equal(status, 200);
    assert.match(body, /<h1[^>]*>详情页渲染<\/h1>/);
    assert.match(body, /<pre class="shiki/);
    assert.match(body, /<table>/);
    assert.match(body, /id="第一节"/, "标题带 id 供锚点使用");
  });

  it("mermaid 围栏会变成待渲染容器，源码原文保留在 data-src", async () => {
    const src = "graph TD\n  A[写文章] --> B[渲染]\n  B --> C[snapshot]";
    const post = await createPost(srv.api, {
      title: "图表渲染",
      tags: ["渲染"],
      content: `前后各一段。\n\n\`\`\`mermaid\n${src}\n\`\`\`\n\n结束。\n`,
    });
    const { status, body } = await text(`/posts/${encodeURIComponent(post.slug)}`);
    assert.equal(status, 200);
    assert.match(body, /<div class="mermaid" data-src="graph TD/, "围栏转成 mermaid 容器");
    assert.doesNotMatch(body, /language-mermaid/, "不应再走代码块高亮");
    assert.match(body, /A\[写文章\]/);
    assert.match(body, /前后各一段/);
  });

  it("US3-AC2 草稿与不存在的 slug 都返回 404", async () => {
    const draft = await createPost(srv.api, { title: "草稿不可见", status: "draft" });
    const d = await fetch(`${srv.base}/posts/${encodeURIComponent(draft.slug)}`, { redirect: "manual" });
    assert.equal(d.status, 404);

    const n = await fetch(`${srv.base}/posts/definitely-not-exists`, { redirect: "manual" });
    assert.equal(n.status, 404);
  });

  it("US3-AC3 目录锚点与正文 id 对齐，且有返回列表链接", async () => {
    const post = await createPost(srv.api, {
      title: "目录测试",
      content: "## 甲\n\n内容\n\n### 乙\n\n内容\n",
    });
    const { body } = await text(`/posts/${encodeURIComponent(post.slug)}`);
    assert.match(body, /本文目录/);
    assert.match(body, /href="#%E7%94%B2"/);
    assert.match(body, /id="乙"/);
    assert.match(body, /←\s*归档/);
  });
});

describe("US4 搜索", () => {
  it("US4-AC1 命中已发布文章并高亮关键词", async () => {
    await createPost(srv.api, { title: "WAL 与备份", content: "WAL 模式下备份要注意。", tags: ["SQLite"] });
    const { status, body } = await text("/search?q=WAL");
    assert.equal(status, 200);
    assert.match(body, /<mark>WAL<\/mark>/);
    assert.match(body, /与备份/); // 标题被 <mark> 切成多段，只断言未被切碎的部分
  });

  it("US4-AC2 空关键词 200 且提示输入", async () => {
    const { status, body } = await text("/search?q=%20");
    assert.equal(status, 200);
    assert.match(body, /输入关键词开始搜索/);
  });
});

describe("US5 RSS", () => {
  it("US5-AC1 合法 RSS 2.0，≤20 条，带 pubDate", async () => {
    const res = await srv.api("/rss.xml");
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /application\/rss\+xml/);
    const xml = await res.text();
    assert.match(xml, /<rss version="2.0">/);
    const items = xml.match(/<item>/g) ?? [];
    assert.ok(items.length >= 1 && items.length <= 20, `item 数 ${items.length}`);
    assert.match(xml, /<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4}/);
  });
});

describe("US6 关于与友链", () => {
  it("US6-AC1 展示作者、社交链接与友链", async () => {
    const { status, body } = await text("/about");
    assert.equal(status, 200);
    assert.match(body, /fang/);
    assert.match(body, /github\.com\/fang/);
    assert.match(body, /友链/);
    assert.equal((body.match(/class="friend"/g) ?? []).length >= 1 || (body.match(/个邻居/g) ?? []).length >= 1, true);
  });
});

describe("US8 鉴权", () => {
  it("US8-AC1 未登录访问 /admin 跳登录页", async () => {
    const res = await fetch(`${srv.base}/admin`, { redirect: "manual" });
    assert.ok([301, 302, 303, 307, 308].includes(res.status), `状态 ${res.status}`);
    assert.match(res.headers.get("location") ?? "", /\/admin\/login$/);
  });

  it("US8-AC2 错口令 401 且不回显；对口令建立会话", async () => {
    const bad = await srv.login("fang", "wrong-password");
    assert.equal(bad.status, 401);
    const badBody = await bad.json();
    assert.match(badBody.error.message, /账号或密码不正确/);
    assert.ok(!JSON.stringify(badBody).includes("wrong-password"), "不回显密码");

    const good = await srv.login();
    assert.equal(good.status, 200);
    assert.match(srv.cookie, /^session=/);
  });

  it("US8-AC3 登录后 /admin 列出含草稿的全部文章", async () => {
    const { status, body } = await text("/admin");
    assert.equal(status, 200);
    assert.match(body, /草稿不可见/, "草稿在后台列表里");
    assert.match(body, /已发布/);
  });
});

describe("US9 写作", () => {
  it("US9-AC1 建文章；slug 留空则按标题生成且唯一", async () => {
    const a = await createPost(srv.api, { title: "自动 slug 测试" });
    assert.ok(a.slug.length > 0);
    const b = await createPost(srv.api, { title: "自动 slug 测试" });
    assert.notEqual(a.slug, b.slug, "同名标题自动加序号");
    assert.match(b.slug, /-2$/);
  });

  it("US9-AC2 上传图片返回可访问 URL；非图片 415", async () => {
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
      "base64",
    );
    const fd = new FormData();
    fd.append("file", new Blob([png], { type: "image/png" }), "pixel.png");
    const up = await srv.api("/api/upload", { method: "POST", body: fd });
    assert.equal(up.status, 201);
    const { url } = await up.json();
    assert.match(url, /^\/uploads\/\d{4}\/\d{2}\/.+\.png$/);
    const served = await srv.api(url);
    assert.equal(served.status, 200);
    assert.match(served.headers.get("content-type") ?? "", /image\/png/);

    const bad = new FormData();
    bad.append("file", new Blob(["hello"], { type: "text/plain" }), "a.txt");
    const rejected = await srv.api("/api/upload", { method: "POST", body: bad });
    assert.equal(rejected.status, 415);
  });

  it("US9-AC3 预览与详情页用同一渲染管线（输出一致）", async () => {
    const md = "## 一致性\n\n```ts\nconst same = true;\n```\n";
    const pv = await srv.api("/api/preview", { method: "POST", body: JSON.stringify({ content: md }) });
    assert.equal(pv.status, 200);
    const { html } = await pv.json();
    assert.match(html, /<pre class="shiki/);

    const post = await createPost(srv.api, { title: "预览一致", content: md });
    const { body } = await text(`/posts/${encodeURIComponent(post.slug)}`);
    const bodyShiki = body.match(/<pre class="shiki[^"]*"/)?.[0];
    const pvShiki = html.match(/<pre class="shiki[^"]*"/)?.[0];
    assert.equal(bodyShiki, pvShiki, "两处高亮标签一致");
  });
});

describe("US10 状态与删除", () => {
  it("US10-AC1 首次发布写 publishedAt，之后再保存不覆盖", async () => {
    const p = await createPost(srv.api, { title: "publishedAt 规则", status: "draft" });
    const first = await srv.api(`/api/posts/${p.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "published" }),
    });
    assert.equal(first.status, 200);
    const after1 = await (await srv.api(`/api/posts/${p.id}`)).json();
    assert.ok(after1.publishedAt, "首次发布写入时间");

    await new Promise((r) => setTimeout(r, 30));
    await srv.api(`/api/posts/${p.id}`, {
      method: "PUT",
      body: JSON.stringify({
        title: "publishedAt 规则（改标题）",
        content: after1.content,
        tags: after1.tags,
        status: "published",
      }),
    });
    const after2 = await (await srv.api(`/api/posts/${p.id}`)).json();
    assert.equal(after2.publishedAt, after1.publishedAt, "已发布再保存不覆盖 publishedAt");
  });

  it("US10-AC2 删除后 slug 404、列表不出现", async () => {
    const p = await createPost(srv.api, { title: "待删除的文章", tags: ["删除"] });
    const del = await srv.api(`/api/posts/${p.id}`, { method: "DELETE" });
    assert.equal(del.status, 204);

    const page = await fetch(`${srv.base}/posts/${encodeURIComponent(p.slug)}`, { redirect: "manual" });
    assert.equal(page.status, 404);
    const list = await text("/posts");
    assert.ok(!list.body.includes("待删除的文章"));
  });

  it("US10-AC3 重复 slug 创建返回 409 且不产生第二条", async () => {
    const a = await createPost(srv.api, { title: "slug 冲突甲", slug: "conflict-slug" });
    const dup = await srv.api("/api/posts", {
      method: "POST",
      body: JSON.stringify({ title: "slug 冲突乙", slug: "conflict-slug", content: "x", tags: [], status: "draft" }),
    });
    assert.equal(dup.status, 409);
    const err = await dup.json();
    assert.match(err.error.message, /slug 已存在/);
    assert.equal(a.slug, "conflict-slug");

    const list = await (await srv.api("/api/posts?pageSize=100")).json(); // createPost 默认 published，不按状态过滤
    assert.equal(list.items.filter((p) => p.slug === "conflict-slug").length, 1);
  });
});

describe("设置 站点配置与口令", () => {
  it("未登录读取配置返回 401", async () => {
    const saved = srv.cookie;
    // 用不带 cookie 的裸 fetch 验证鉴权
    const res = await fetch(`${srv.base}/api/settings`, { redirect: "manual" });
    assert.equal(res.status, 401);
    assert.equal(saved, srv.cookie);
  });

  it("保存站点信息后首页、关于页、RSS 同步变化，非法友链被拒", async () => {
    await srv.login();
    const before = await (await srv.api("/api/settings")).json();
    assert.equal(before.settings.title.length > 0, true);

    const put = await srv.api("/api/settings", {
      method: "PUT",
      body: JSON.stringify({
        title: "测试站·改名",
        tagline: "换过的副标题",
        friends: [{ name: "友链甲", desc: "一句话", url: "https://example.com" }],
      }),
    });
    assert.equal(put.status, 200);
    const after = await put.json();
    assert.equal(after.settings.title, "测试站·改名");
    assert.equal(after.settings.authorName, before.settings.authorName, "没传的字段保持原值");

    const home = (await text("/")).body;
    assert.match(home, /测试站<span>·<\/span>改名/);
    assert.match(home, /<title>测试站·改名<\/title>/);
    assert.match(home, /换过的副标题/, "首页大标题用配置里的副标题");
    const about = (await text("/about")).body;
    assert.match(about, /友链甲/);
    const rss = (await text("/rss.xml")).body;
    assert.match(rss, /<title>测试站·改名<\/title>/);

    const bad = await srv.api("/api/settings", {
      method: "PUT",
      body: JSON.stringify({ friends: [{ name: "坏链接", desc: "", url: "不是网址" }] }),
    });
    assert.equal(bad.status, 400);

    // 还原，避免影响后面的用例
    const restore = await srv.api("/api/settings", {
      method: "PUT",
      body: JSON.stringify({
        title: before.settings.title,
        tagline: before.settings.tagline,
        friends: before.settings.friends,
      }),
    });
    assert.equal(restore.status, 200);
    const back = (await text("/")).body;
    assert.doesNotMatch(back, /测试站/);
  });

  it("改口令：当前口令错 401、成功后旧口令失效、新口令可登录", async () => {
    await srv.login();
    const wrong = await srv.api("/api/settings/password", {
      method: "POST",
      body: JSON.stringify({ currentPassword: "not-my-password", newPassword: "BrandNewPass9" }),
    });
    assert.equal(wrong.status, 401);

    const shortPw = await srv.api("/api/settings/password", {
      method: "POST",
      body: JSON.stringify({ currentPassword: "changeme123", newPassword: "short" }),
    });
    assert.equal(shortPw.status, 400);

    const oldCookie = srv.cookie;
    const ok = await srv.api("/api/settings/password", {
      method: "POST",
      body: JSON.stringify({ currentPassword: "changeme123", newPassword: "BrandNewPass9" }),
    });
    assert.equal(ok.status, 200, "改口令成功");
    const newCookie = (ok.headers.get("set-cookie") ?? "").match(/session=[^;]+/)?.[0];
    assert.ok(newCookie, "当场换发新会话");

    // 旧 Cookie 立刻失效：接口 401，后台页面被踢回登录
    const stale = await fetch(`${srv.base}/api/posts`, { headers: { cookie: oldCookie }, redirect: "manual" });
    assert.equal(stale.status, 401, "改口令后旧会话失效");
    const stalePage = await fetch(`${srv.base}/admin/settings`, { headers: { cookie: oldCookie }, redirect: "manual" });
    assert.equal(stalePage.status, 307, "旧会话进不了后台页");

    // 旧口令登不进，新口令可以
    const oldLogin = await fetch(`${srv.base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "fang", password: "changeme123" }),
    });
    assert.equal(oldLogin.status, 401);
    const newLogin = await srv.login("fang", "BrandNewPass9");
    assert.equal(newLogin.status, 200);

    // 改回去，让后续用例仍能用 changeme123
    const revert = await srv.api("/api/settings/password", {
      method: "POST",
      body: JSON.stringify({ currentPassword: "BrandNewPass9", newPassword: "changeme123" }),
    });
    assert.equal(revert.status, 200);
    assert.equal((await srv.login()).status, 200);
  });
});
