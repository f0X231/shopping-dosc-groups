import type { NextConfig } from "next";
import { ALLOWED_IMAGE_HOSTS, ownImageHost } from "./src/lib/image-hosts";

const imageHosts = [...ALLOWED_IMAGE_HOSTS, ...(ownImageHost() ? [ownImageHost() as string] : [])];

// NEXT_PUBLIC_SITE_URL ถูกฝังตอน build (canonical, sitemap, robots, JSON-LD, metadataBase)
// ค่าผิดรูปแบบ → หยุด build พร้อมข้อความชัดเจน (แทนที่จะพังตอน new URL() ใน layout)
const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
if (rawSiteUrl) {
  let parsed: URL | null = null;
  try {
    parsed = new URL(rawSiteUrl);
  } catch {
    parsed = null;
  }
  if (!parsed || (parsed.protocol !== "https:" && parsed.protocol !== "http:") || parsed.pathname !== "/" || parsed.search) {
    throw new Error(`NEXT_PUBLIC_SITE_URL ไม่ถูกต้อง: "${rawSiteUrl}" — ต้องเป็น origin เช่น https://www.example.com (ไม่มี path)`);
  }
}
const isHttpsSite = rawSiteUrl?.startsWith("https://") ?? false;

/**
 * Security headers ทุก response
 * - CSP แบบเต็ม (script-src) ไม่ใส่ เพราะต้องใช้ nonce → ทุกหน้ากลายเป็น dynamic (เสีย ISR) — ใส่เฉพาะ directive ที่ไม่กระทบ
 * - HSTS เฉพาะเมื่อเว็บเป็น https (ไม่ใส่ includeSubDomains/preload — ต้องแน่ใจก่อนว่าทุก subdomain เป็น https)
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=(), browsing-topics=()",
  },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isHttpsSite ? [{ key: "Strict-Transport-Security", value: "max-age=63072000" }] : []),
];

const nextConfig: NextConfig = {
  // Production บน Shared Host / Container: server.js + node_modules เฉพาะที่ใช้จริง (เล็กกว่า, RAM น้อยกว่า)
  // รันด้วย `npm run start` (scripts/start-standalone.mjs) — postbuild คัดลอก public/ และ .next/static ให้แล้ว
  output: "standalone",
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,

  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 7,
    // แก้รายการโดเมนที่ src/lib/image-hosts.ts (ใช้ร่วมกับ validation ของ CMS)
    remotePatterns: imageHosts.map((hostname) => ({ protocol: "https" as const, hostname, pathname: "/**" })),
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
