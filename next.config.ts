import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A pnpm-lock.yaml one level up (unrelated project) makes Next.js misdetect the
  // workspace root; pin it explicitly to this project.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
