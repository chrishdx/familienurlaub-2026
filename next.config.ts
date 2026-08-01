import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  // GitHub Pages serves this repository below /familienurlaub-2026/.  Keeping
  // the route itself at / lets vinext generate index.html reliably; only
  // static assets need the repository prefix.
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
};

export default nextConfig;
