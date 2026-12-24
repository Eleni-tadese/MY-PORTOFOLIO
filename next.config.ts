import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Screenshots of job posts are sent to an admin Server Action (default limit is 1 MB).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
