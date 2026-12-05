import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Rota photos are compressed in the browser before upload, but PDFs can be larger.
  experimental: { serverActions: { bodySizeLimit: "12mb" } },

  // Team pages and calendar feeds hold people's names and shifts: keep them
  // out of search results. A header (not robots.txt) so crawlers that find a
  // link can still fetch the page, see this, and drop it from their index.
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/t/:path*", headers: noindex },
      { source: "/cal/:path*", headers: noindex },
    ];
  },
};

export default nextConfig;
