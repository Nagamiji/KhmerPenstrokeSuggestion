import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  reactStrictMode: false, // Disable for development
  // Remove webpack config and use turbopack instead
  experimental: {
    webpackBuildWorker: false, // Disable webpack worker
  },
};

export default nextConfig;