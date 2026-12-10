import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Playwright and the capture harness drive the dev server at 127.0.0.1;
  // without this, Next 16 blocks /_next/hmr from that origin and the client
  // bundle never finishes booting there.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
