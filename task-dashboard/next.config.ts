import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin project root so Turbopack doesn't infer parent (avoids blank page / wrong bundle)
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
