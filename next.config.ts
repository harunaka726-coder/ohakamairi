import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Real-device testing over the same Wi-Fi (dev server only).
  allowedDevOrigins: ["192.168.*.*"],
  // cacheComponents / partialPrefetching hang on Cloudflare Workers (OpenNext) for now.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
