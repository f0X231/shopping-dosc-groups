/**
 * โดเมนรูปภาพที่อนุญาต — ใช้ร่วมกันระหว่าง next.config.ts (images.remotePatterns)
 * และ zod validation ใน CMS (กันบันทึก URL ที่ next/image จะ error ตอน render)
 * รองรับ wildcard "**." นำหน้า = subdomain ใดก็ได้
 */
export const ALLOWED_IMAGE_HOSTS: readonly string[] = [
  // Shopee
  "down-th.img.susercontent.com",
  "cf.shopee.co.th",
  // Lazada
  "**.slatic.net",
  "**.lazcdn.com",
  // TikTok Shop
  "**.ibyteimg.com",
  "**.tiktokcdn.com",
  // Amazon
  "m.media-amazon.com",
];

/** CDN ของเว็บเราเอง (ตั้งใน .env) */
export function ownImageHost(): string | null {
  const raw = process.env.NEXT_PUBLIC_IMAGE_HOST;
  if (!raw) return null;
  try {
    return new URL(raw).hostname;
  } catch {
    return null;
  }
}

function hostMatches(hostname: string, pattern: string): boolean {
  if (pattern.startsWith("**.")) {
    const base = pattern.slice(3);
    return hostname === base || hostname.endsWith(`.${base}`);
  }
  return hostname === pattern;
}

/** URL รูปที่ใช้ได้: path ภายในเว็บ (/...) หรือ https จากโดเมนที่อนุญาต */
export function isAllowedImageUrl(value: string): boolean {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const own = ownImageHost();
    return (own !== null && url.hostname === own) || ALLOWED_IMAGE_HOSTS.some((p) => hostMatches(url.hostname, p));
  } catch {
    return false;
  }
}
