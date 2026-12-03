import type { NextConfig } from "next";

// Static export: `next build` writes plain HTML/CSS/JS to out/, served by GitHub Pages (or any static host).
// BASE_PATH is "/govstocks" on GitHub Pages (https://ameto25.github.io/govstocks/) and empty for a custom domain or local preview.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: true },
  poweredByHeader: false,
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
