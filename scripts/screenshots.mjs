// 4b 实跑截图：真数据库、真登录后的后台。
// 用法：node scripts/screenshots.mjs [baseUrl] [outDir]
// 前置：npm run build && npx next start -p 3100；库里至少有示例文章。
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "http://127.0.0.1:3100";
const OUT = process.argv[3] ?? "docs/pipeline/03-code-shots/4b";
const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const USER = process.env.ADMIN_USER ?? "fang";
const PASS = process.env.ADMIN_PASS ?? "changeme123";

mkdirSync(OUT, { recursive: true });

const PUBLIC = [
  ["P1-home", "/"],
  ["P2-posts", "/posts"],
  ["P2-posts-tag", "/posts?tag=SQLite"],
  ["P3-post-detail", "/posts/sqlite-wal-on-mac"],
  ["P4-tags", "/tags"],
  ["P5-search", "/search?q=WAL"],
  ["P6-about", "/about"],
  ["P7-admin-login", "/admin/login"],
];

const ADMIN = [
  ["P8-admin-posts", "/admin"],
  ["P8-admin-drafts", "/admin?status=draft"],
  ["P9-admin-editor", "/admin/posts/2"],
  ["P9-admin-new", "/admin/posts/new"],
];

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox"],
});

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 250));
}

async function shoot(page, name, path, theme = "light") {
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: theme }]);
  await page.goto(BASE + path, { waitUntil: "networkidle0" });
  await page.evaluate((t) => {
    localStorage.setItem("theme", t);
    document.documentElement.dataset.theme = t;
  }, theme);
  await settle(page);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  console.log("shot", name, theme, overflow > 1 ? `⚠ 横向溢出 ${overflow}px` : "");
}

const desktop = await browser.newPage();
await desktop.setViewport({ width: 1280, height: 900, deviceScaleFactor: 2 });

for (const [name, path] of PUBLIC) await shoot(desktop, name, path);
await shoot(desktop, "P1-home-dark", "/", "dark");

// 登录后截后台
await desktop.goto(`${BASE}/admin/login`, { waitUntil: "networkidle0" });
await desktop.type("#username", USER);
await desktop.type("#password", "wrong-password");
await desktop.click("button.submit");
await desktop.waitForSelector(".alert", { timeout: 5000 });
await settle(desktop);
await desktop.screenshot({ path: `${OUT}/P7-admin-login-error.png` });
console.log("shot P7-admin-login-error");

await desktop.$eval("#password", (el) => (el.value = ""));
await desktop.type("#password", PASS);
await desktop.click("button.submit");
await desktop.waitForFunction(() => location.pathname === "/admin", { timeout: 8000 });

for (const [name, path] of ADMIN) await shoot(desktop, name, path);

const mobile = await browser.newPage();
await mobile.setViewport({ width: 375, height: 812, deviceScaleFactor: 2 });
for (const [name, path] of [
  ["P1-home-375", "/"],
  ["P3-detail-375", "/posts/sqlite-wal-on-mac"],
]) {
  await shoot(mobile, name, path);
}

// 移动端后台要带登录态
await mobile.goto(`${BASE}/admin/login`, { waitUntil: "networkidle0" });
await mobile.type("#username", USER);
await mobile.type("#password", PASS);
await mobile.click("button.submit");
await mobile.waitForFunction(() => location.pathname === "/admin", { timeout: 8000 });
for (const [name, path] of [
  ["P8-admin-375", "/admin"],
  ["P9-editor-375", "/admin/posts/2"],
]) {
  await shoot(mobile, name, path);
}

await browser.close();
