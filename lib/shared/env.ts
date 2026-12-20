import { z } from "zod";

/**
 * 环境变量校验。缺项时启动即报错，而不是在登录时才 500。
 * 4b 起所有需要密钥的地方都从这里取。
 */
const schema = z.object({
  ADMIN_USER: z.string().min(1).max(64).default("fang"),
  ADMIN_PASSWORD_HASH: z.string().min(20, "ADMIN_PASSWORD_HASH 必须是 bcrypt 哈希"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET 至少 32 字节"),
  SITE_URL: z.string().url().default("http://127.0.0.1:3100"),
  DATA_DIR: z.string().default("data"),
});

let cached: z.infer<typeof schema> | null = null;

export function env() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`环境变量校验失败 —— ${detail}。请复制 .env.example 为 .env 后重启。`);
  }
  cached = parsed.data;
  return cached;
}
