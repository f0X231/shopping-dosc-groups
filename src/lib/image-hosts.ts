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
  // รูปโปรไฟล์ลูกค้าที่ login ด้วย Google
  "lh3.googleusercontent.com",
];

/**
 * โดเมนรูปของเว็บเราเอง (ตั้งใน .env) — เฉพาะ host ที่ระบุ ไม่ใช้ wildcard "*.supabase.co"
 * เพราะจะอนุญาตรูปจากโปรเจกต์ Supabase ของใครก็ได้
 *   S3_PUBLIC_URL          ที่เก็บรูปเมื่อ STORAGE_DRIVER=s3 (next.config.ts ฝังค่าให้ client component อ่านได้)
 *   NEXT_PUBLIC_IMAGE_HOST CDN อื่นเพิ่มเติม (ไม่บังคับ)
 * ต้องอ้าง process.env.X ตรง ๆ — Next แทนค่าตอน build เฉพาะรูปแบบนี้
 */
export function ownImageHosts(): string[] {
  const hosts = new Set<string>();
  for (const raw of [process.env.S3_PUBLIC_URL, process.env.NEXT_PUBLIC_IMAGE_HOST]) {
    if (!raw) continue;
    try {
      hosts.add(new URL(raw).hostname);
    } catch {
      // ค่าผิดรูปแบบ = ไม่อนุญาต (S3_PUBLIC_URL ถูกตรวจใน next.config.ts แล้ว)
    }
  }
  return [...hosts];
}

function hostMatches(hostname: string, pattern: string): boolean {
  if (pattern.startsWith("**.")) {
    const base = pattern.slice(3);
    return hostname === base || hostname.endsWith(`.${base}`);
  }
  return hostname === pattern;
}

/**
 * path ภายในที่อนุญาต:
 *   /uploads/YYYY/MM/<uuid>.webp — ไฟล์ที่อัปโหลดผ่าน CMS
 *   /images/...                  — ไฟล์ static ใน public/images
 * ห้าม "..", "//", query string และอักขระพิเศษ
 */
const LOCAL_IMAGE_PATTERN = /^\/(?:uploads\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.webp|images\/[A-Za-z0-9_\-/]+\.(?:webp|png|jpe?g|gif|avif|svg))$/;

export function isAllowedLocalImagePath(value: string): boolean {
  return LOCAL_IMAGE_PATTERN.test(value) && !value.includes("..") && !value.includes("//");
}

/** URL รูปที่ใช้ได้: path ภายในที่อนุญาต หรือ https จากโดเมนที่อนุญาต */
export function isAllowedImageUrl(value: string): boolean {
  if (value.startsWith("/")) return isAllowedLocalImagePath(value);
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    return ownImageHosts().includes(url.hostname) || ALLOWED_IMAGE_HOSTS.some((p) => hostMatches(url.hostname, p));
  } catch {
    return false;
  }
}
