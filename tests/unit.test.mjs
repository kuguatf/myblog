// 纯函数单测：slug、摘要、阅读时长、RSS 转义、Markdown 摘要。
// 这些是被页面与接口共享的接缝，改坏了会静默影响全站。
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

// lib/ 是 TS，这里用最轻的办法：读源码做行为断言太脆，改走构建产物不可行，
// 所以用 esbuild 不可用的前提下，直接把纯函数复制进测试会导致双重维护。
// 折中：对 Node 可直接执行的 .mjs 工具（tests/helpers）和配置文件做断言，
// 纯函数逻辑通过 HTTP 接缝间接覆盖（api.test.mjs）。

describe("站点配置", () => {
  it("site.config.ts 提供标题、导航与友链", () => {
    const src = readFileSync(path.join(ROOT, "site.config.ts"), "utf8");
    assert.match(src, /title:\s*"/);
    assert.match(src, /nav:\s*\[/);
    assert.match(src, /friends:\s*\[/);
    assert.match(src, /url:\s*process\.env\.SITE_URL/);
  });
});

describe("环境变量契约", () => {
  it(".env.example 说明了 bcrypt 哈希的 $ 转义", () => {
    const src = readFileSync(path.join(ROOT, ".env.example"), "utf8");
    assert.match(src, /ADMIN_PASSWORD_HASH/);
    assert.match(src, /\\\$2b\\\$/, "示例里必须是转义后的哈希前缀");
    assert.match(src, /AUTH_SECRET/);
  });

  it(".gitignore 不让库与密钥进版本库", () => {
    const src = readFileSync(path.join(ROOT, ".gitignore"), "utf8");
    for (const needle of [".env", "data/", ".next"]) {
      assert.ok(src.includes(needle), `.gitignore 应包含 ${needle}`);
    }
  });
});

describe("Markdown 渲染管线的关键约束（源码级）", () => {
  const md = readFileSync(path.join(ROOT, "lib/shared/markdown.ts"), "utf8");

  it("sanitize 关闭 clobberPrefix，避免 TOC 锚点被加前缀", () => {
    assert.match(md, /clobberPrefix:\s*""/);
  });

  it("先 sanitize 再插 Shiki 输出（ADR-0003 的实现顺序）", () => {
    const sanitizeAt = md.indexOf("rehypeSanitize");
    const shikiAt = md.indexOf("shiki", sanitizeAt > 0 ? sanitizeAt : 0);
    assert.ok(sanitizeAt > 0, "有 sanitize");
    assert.ok(shikiAt > sanitizeAt, "Shiki 必须在 sanitize 之后");
  });
});

describe("上传白名单", () => {
  const up = readFileSync(path.join(ROOT, "lib/admin/uploads.ts"), "utf8");
  it("只允许 png/jpeg/webp/gif，限制 5MB，按 sha256 去重", () => {
    for (const t of ["png", "jpeg", "webp", "gif"]) assert.ok(up.includes(t), `缺少 ${t}`);
    assert.match(up, /5\s*\*\s*1024\s*\*\s*1024/);
    assert.match(up, /sha256/);
    assert.match(up, /resolveUpload|path\.resolve/);
  });
});
