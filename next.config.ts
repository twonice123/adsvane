import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  // Photos are resized in the browser before upload, so 4 MB is plenty.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Reels was renamed Clips; old /reels links still open the Clips page.
  async redirects() {
    return [{ source: "/reels", destination: "/clips", permanent: true }];
  },
};
export default nextConfig;
