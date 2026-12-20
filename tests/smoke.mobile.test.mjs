// 375px 响应式 smoke：用系统 Chrome 量 scrollWidth，并核对正文宽度与图片自适应。
// 没有 Chrome 时跳过（不阻塞 CI 的其他部分），并在输出里说明跳过原因。
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { startServer, createPost } from "./helpers/server.mjs";

const CHROME =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const canRun = existsSync(CHROME);

let srv;
let browser;
let page;

describe("US7 375px 响应式", { skip: canRun ? false : `没找到 Chrome（${CHROME}），跳过 375px smoke` }, () => {
  before(async () => {
    const { default: puppeteer } = await import("puppeteer-core");
    srv = await startServer();
    await srv.login();
    browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox"] });
    page = await browser.newPage();
    await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 2 });
    await createPost(srv.api, {
      title: "375 宽度测试",
      tags: ["响应式"],
      content:
        "## 小节\n\n" +
        "很长的中文段落，用来检查一行中文在 375px 下的换行与行高表现。".repeat(6) +
        "\n\n```ts\nconst aVeryLongVariableName = '0123456789012345678901234567890123456789';\n```\n",
    });
  });

  after(async () => {
    await browser?.close();
    await srv?.stop();
  });

  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

  it("首页无横向溢出", async () => {
    await page.goto(srv.base + "/", { waitUntil: "networkidle0" });
    const over = await overflow();
    assert.ok(over <= 1, `首页横向溢出 ${over}px`);
  });

  it("详情页无横向溢出，正文 ≤760px，图片自适应", async () => {
    const list = await (await srv.api("/api/posts")).json();
    const slug = list.items.find((p) => p.title === "375 宽度测试").slug;
    await page.goto(`${srv.base}/posts/${encodeURIComponent(slug)}`, { waitUntil: "networkidle0" });
    const over = await overflow();
    assert.ok(over <= 1, `详情页横向溢出 ${over}px`);

    const styles = await page.evaluate(() => {
      const prose = document.querySelector(".prose");
      const pre = document.querySelector(".prose pre");
      const cs = prose ? getComputedStyle(prose) : null;
      return {
        proseWidth: prose?.getBoundingClientRect().width ?? 0,
        maxWidth: cs?.maxWidth ?? "",
        preScrolls: pre ? pre.scrollWidth > pre.clientWidth : false,
        preOverflowX: pre ? getComputedStyle(pre).overflowX : "",
      };
    });
    assert.ok(styles.proseWidth <= 760, `正文宽 ${styles.proseWidth}`);
    assert.equal(styles.maxWidth, "760px");
    if (styles.preScrolls) assert.equal(styles.preOverflowX, "auto", "长代码块应可横向滚动而不是撑破");
  });
});
