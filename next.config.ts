import type { NextConfig } from "next";

/**
 * Pawly backend the admin panel talks to. The browser only ever calls this
 * app's own /api/* path and Next.js forwards it here, because the API does
 * not allow cross-origin requests from the admin domains.
 */
const API_URL = (process.env.PAWLY_API_URL ?? "https://pawly-api-1242.onrender.com").replace(/\/$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // The API can take up to a minute to wake up on Render's free tier.
    proxyTimeout: 90_000,
  },
  // The Super admin pages were removed: old links and emails land on Settings or the sign-in.
  async redirects() {
    return [
      { source: "/super-admin/sign-in", destination: "/sign-in", permanent: false },
      { source: "/super-admin/:path*", destination: "/settings", permanent: false },
    ];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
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
