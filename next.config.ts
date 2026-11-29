import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@anthropic-ai/sdk"],
  experimental: { serverActions: { bodySizeLimit: "32mb" } },
};

export default nextConfig;
