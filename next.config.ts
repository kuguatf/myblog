import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // better-sqlite3 是原生模块，必须留在 Node 侧、不参与打包
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
