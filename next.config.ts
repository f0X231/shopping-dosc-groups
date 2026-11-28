import type { NextConfig } from "next";
import { ALLOWED_IMAGE_HOSTS, ownImageHost } from "./src/lib/image-hosts";

const imageHosts = [...ALLOWED_IMAGE_HOSTS, ...(ownImageHost() ? [ownImageHost() as string] : [])];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,

  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    // แก้รายการโดเมนที่ src/lib/image-hosts.ts (ใช้ร่วมกับ validation ของ CMS)
    remotePatterns: imageHosts.map((hostname) => ({ protocol: "https" as const, hostname, pathname: "/**" })),
  },

  async redirects() {
    return [
      {
        source: "/shopping/latest",
        destination: "/shopping/all-latest",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
