import "server-only";
import type { NextRequest } from "next/server";

function hostOf(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * กัน CSRF สำหรับ route handler ที่ใช้ cookie (อัปโหลดรูป, นำเข้า CSV, sync-preferences)
 * - ไม่มี Origin (request แบบ same-origin เก่า / เครื่องมือ CLI) → ผ่าน (cookie SameSite=lax กันอีกชั้น)
 * - "Origin: null" หรือ parse ไม่ได้ → ไม่ผ่าน (เดิม new URL("null") throw → 500)
 * - host ที่ยอมรับ: Host, X-Forwarded-Host (reverse proxy / shared host ที่ส่ง Host ภายในมา) และโดเมนใน NEXT_PUBLIC_SITE_URL
 *   (X-Forwarded-Host ปลอมได้เฉพาะ request ของผู้โจมตีเอง — browser ของเหยื่อตั้ง Origin ให้เอง จึงใช้กัน CSRF ได้)
 */
export function isSameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) return true;
  const originHost = hostOf(origin);
  if (!originHost) return false;

  const allowed = new Set<string>();
  const host = request.headers.get("host");
  if (host) allowed.add(host.toLowerCase());
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwarded) allowed.add(forwarded.toLowerCase());
  const site = hostOf(process.env.NEXT_PUBLIC_SITE_URL);
  if (site) allowed.add(site);
  return allowed.has(originHost);
}
