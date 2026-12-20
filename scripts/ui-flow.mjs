// 阶段 4b 端到端流程验证：真登录 → 写文章 → 存草稿 → 发布 → 前台可见 → 退出。
// 用法：node scripts/ui-flow.mjs [baseUrl]
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] ?? "http://127.0.0.1:3100";
const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const USER = process.env.ADMIN_USER ?? "fang";
const PASS = process.env.ADMIN_PASS ?? "changeme123";

const steps = [];
const ok = (name, extra = "") => {
  steps.push(`PASS ${name}${extra ? " · " + extra : ""}`);
  console.log(`PASS ${name}${extra ? " · " + extra : ""}`);
};
const bad = (name, extra = "") => {
  steps.push(`FAIL ${name}${extra ? " · " + extra : ""}`);
  console.log(`FAIL ${name}${extra ? " · " + extra : ""}`);
};

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });

const text = async (sel) => (await page.$eval(sel, (el) => el.textContent?.trim())) ?? "";

try {
  // 1. 未登录访问 /admin 被送回登录页
  await page.goto(`${BASE}/admin`, { waitUntil: "networkidle0" });
  page.url().includes("/admin/login") ? ok("未登录访问 /admin 重定向登录") : bad("未登录重定向", page.url());

  // 2. 错误口令 → 页面内错误提示
  await page.type("#username", USER);
  await page.type("#password", "definitely-wrong");
  await page.click("button.submit");
  await page.waitForSelector(".alert", { timeout: 5000 });
  ok("错误口令显示提示", await text(".alert"));

  // 3. 正确口令 → /admin
  await page.$eval("#password", (el) => (el.value = ""));
  await page.type("#password", PASS);
  await page.click("button.submit");
  await page.waitForFunction(() => location.pathname === "/admin", { timeout: 8000 });
  await page.waitForSelector("table tbody tr", { timeout: 8000 });
  ok("口令正确进入后台", `${(await page.$$("table tbody tr")).length} 行`);

  // 4. 新建文章
  await page.goto(`${BASE}/admin/posts/new`, { waitUntil: "networkidle0" });
  const title = `端到端验证：${new Date().toISOString().slice(11, 19)}`;
  await page.type("input.titleinput", title);
  await page.type('input[aria-label="添加标签"]', "验证");
  await page.keyboard.press("Enter");
  await page.type("textarea", "## 小节\n\n正文里有一段 `code` 与：\n\n```ts\nconst ok = true;\n```\n");
  // 等实时预览拿到渲染结果
  await page.waitForFunction(
    () => document.querySelector(".preview")?.querySelector("pre") !== null,
    { timeout: 8000 },
  );
  ok("编辑器实时预览渲染");

  await page.evaluate(() => {
    [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "存草稿")?.click();
  });
  await page.waitForFunction(() => /^\/admin\/posts\/\d+$/.test(location.pathname), { timeout: 10000 });
  const id = page.url().split("/").pop();
  const pill = await text(".topbar .pill");
  pill === "草稿" ? ok("存草稿成功", `id=${id}`) : bad("存草稿状态", pill);

  // 5. 草稿不进前台
  await page.goto(`${BASE}/posts`, { waitUntil: "networkidle0" });
  (await page.content()).includes(title) ? bad("草稿泄漏到归档页") : ok("草稿不出现在归档页");

  // 6. 发布
  await page.goto(`${BASE}/admin/posts/${id}`, { waitUntil: "networkidle0" });
  await page.evaluate(() => {
    [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "发布")?.click();
  });
  await page.waitForFunction(
    () => document.querySelector(".topbar .pill")?.textContent?.trim() === "已发布",
    { timeout: 10000 },
  );
  ok("发布成功");

  // 7. 前台可见 + 代码块带 shiki 类
  await page.goto(`${BASE}/posts`, { waitUntil: "networkidle0" });
  (await page.content()).includes(title) ? ok("归档页出现新文章") : bad("归档页缺新文章");

  const link = await page.evaluate(() => {
    const a = [...document.querySelectorAll("a")].find((x) =>
      x.textContent?.includes("端到端验证"),
    );
    return a?.getAttribute("href") ?? null;
  });
  if (!link) bad("找不到详情链接");
  else {
    await page.goto(BASE + link, { waitUntil: "networkidle0" });
    const shiki = await page.$$eval(".prose pre.shiki", (els) => els.length);
    shiki > 0 ? ok("详情页代码高亮保留", link) : bad("详情页无 shiki 高亮", link);
  }

  // 8. 搜索能命中
  await page.goto(`${BASE}/search?q=${encodeURIComponent("端到端验证")}`, { waitUntil: "networkidle0" });
  (await page.content()).includes("端到端验证") ? ok("搜索命中新文章") : bad("搜索未命中");

  // 9. 退出后 /admin 回到登录（退出入口在后台侧栏）
  await page.goto(`${BASE}/admin`, { waitUntil: "networkidle0" });
  await page.evaluate(() => {
    [...document.querySelectorAll("button, a")].find((b) => b.textContent?.includes("退出"))?.click();
  });
  await page.waitForFunction(() => location.pathname.startsWith("/admin/login"), { timeout: 8000 });
  await page.goto(`${BASE}/admin`, { waitUntil: "networkidle0" });
  page.url().includes("/admin/login") ? ok("退出后后台不可达") : bad("退出后仍可进后台", page.url());

  const fails = steps.filter((s) => s.startsWith("FAIL")).length;
  console.log(`\n== ${steps.length - fails} PASS / ${fails} FAIL ==`);
} catch (e) {
  bad("流程中断", String(e).split("\n")[0]);
  process.exitCode = 1;
} finally {
  await browser.close();
}
