import type { NextConfig } from "next";
import type { RemotePattern } from "next/dist/shared/lib/image-config";

/** CDN/storage ของเว็บเราเอง (เช่น R2, S3, Cloudinary) — ตั้งใน .env ถ้ามี */
function ownImageHost(): RemotePattern[] {
  const raw = process.env.NEXT_PUBLIC_IMAGE_HOST;
  if (!raw) return [];
  const url = new URL(raw);
  return [{ protocol: "https", hostname: url.hostname, pathname: "/**" }];
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,

  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    remotePatterns: [
      ...ownImageHost(),
      // Shopee
      { protocol: "https", hostname: "down-th.img.susercontent.com", pathname: "/**" },
      { protocol: "https", hostname: "cf.shopee.co.th", pathname: "/**" },
      // Lazada
      { protocol: "https", hostname: "**.slatic.net", pathname: "/**" },
      { protocol: "https", hostname: "**.lazcdn.com", pathname: "/**" },
      // TikTok Shop
      { protocol: "https", hostname: "**.ibyteimg.com", pathname: "/**" },
      { protocol: "https", hostname: "**.tiktokcdn.com", pathname: "/**" },
      // Amazon
      { protocol: "https", hostname: "m.media-amazon.com", pathname: "/**" },
    ],
  },

  async redirects() {
    return [
      {
        source: "/shopping/latest",
        destination: "/shopping/all-latest",
        permanent: true,
      },
      {
        source: "/",
        destination: "/shopping",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
