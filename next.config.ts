import type { NextConfig } from "next";

const projectRoot = __dirname;

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: projectRoot,
  allowedDevOrigins: ["local-origin.dev", "*.local-origin.dev"],
  turbopack: {
    root: projectRoot,
  },
};

export default nextConfig;
