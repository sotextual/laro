import type { NextConfig } from "next";

// Cloudflare builds with vinext and needs none of this. On Vercel, Next.js serves the pages and hands
// every /api call to the Cloudflare copy, which keeps the only database.
const onVercel: NextConfig = {
  turbopack: { resolveAlias: { "cloudflare:workers": "./lib/vercel/workers.ts" } },
  async rewrites() {
    return { beforeFiles: [{ source: "/api/:path*", destination: "/backend/:path*" }], afterFiles: [], fallback: [] };
  },
};

const nextConfig: NextConfig = process.env.VERCEL ? onVercel : {};

export default nextConfig;
