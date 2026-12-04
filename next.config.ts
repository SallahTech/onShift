import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Rota photos are compressed in the browser before upload, but PDFs can be larger.
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
};

export default nextConfig;
