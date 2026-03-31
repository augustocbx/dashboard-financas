import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["better-sqlite3", "@modelcontextprotocol/sdk", "mcp-remote"],
};

export default nextConfig;
