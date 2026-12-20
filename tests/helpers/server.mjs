// 测试用服务：起一个独立的 next start（临时库 + 随机端口），测完自动关。
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");

async function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/** @returns {Promise<{base:string, port:number, cookie:string, login:()=>Promise<void>, stop:()=>Promise<void>}>} */
export async function startServer() {
  const port = await freePort();
  const dir = mkdtempSync(path.join(tmpdir(), "myblog-test-"));
  const base = `http://127.0.0.1:${port}`;

  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    cwd: ROOT,
    env: {
      ...process.env,
      DATA_DIR: dir,
      SITE_URL: base,
      NODE_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let log = "";
  child.stdout.on("data", (d) => (log += d.toString()));
  child.stderr.on("data", (d) => (log += d.toString()));

  const deadline = Date.now() + 30_000;
  let ready = false;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) {
        ready = true;
        break;
      }
    } catch {
      /* 还没起来 */
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  if (!ready) {
    child.kill("SIGKILL");
    rmSync(dir, { recursive: true, force: true });
    throw new Error(`服务 30s 内没起来（先跑 npm run build）。日志：\n${log.slice(-2000)}`);
  }

  let cookie = "";

  const api = async (pathname, init = {}) => {
    const headers = { ...(init.headers ?? {}) };
    if (cookie) headers.cookie = cookie;
    // FormData 交给 fetch 自己带 boundary，手动设 content-type 会把上传打回 400
    const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
    if (init.body && !isForm && !headers["content-type"]) headers["content-type"] = "application/json";
    return fetch(base + pathname, { ...init, headers, redirect: "manual" });
  };

  return {
    base,
    port,
    get cookie() {
      return cookie;
    },
    api,
    async login(username = "fang", password = process.env.ADMIN_PASS ?? "changeme123") {
      const res = await fetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const setCookie = res.headers.get("set-cookie") ?? "";
      const m = setCookie.match(/session=[^;]+/);
      if (m) cookie = m[0];
      return res;
    },
    async stop() {
      child.kill("SIGTERM");
      await new Promise((r) => setTimeout(r, 300));
      if (child.exitCode === null) child.kill("SIGKILL");
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export async function createPost(api, over = {}) {
  const body = {
    title: over.title ?? "测试文章",
    content: over.content ?? "## 小标题\n\n正文。\n\n```ts\nconst a = 1;\n```\n",
    tags: over.tags ?? ["测试"],
    status: over.status ?? "published",
    ...(over.slug ? { slug: over.slug } : {}),
  };
  const res = await api("/api/posts", { method: "POST", body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`建文章失败 ${res.status}: ${JSON.stringify(data)}`);
  return data;
}
