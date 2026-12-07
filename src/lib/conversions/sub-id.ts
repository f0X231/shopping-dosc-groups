import type { Platform } from "@/generated/prisma/enums";

/**
 * Sub-ID = รหัสติดตามที่ /go แนบไปกับลิงก์ Affiliate แล้ว Marketplace ส่งกลับมาในรายงาน Conversion
 *
 *   c{clickLogId}-a{articleId}     เช่น c1523-a1000004  (ไม่มีบทความ → a0)
 *
 * - ใช้เฉพาะ [a-z0-9-] เพราะ Shopee/Lazada ตัดอักขระพิเศษทิ้ง
 * - Shopee แยก sub_id ด้วย "-" เป็น Sub_id1..5 ในรายงาน → parseSubId() หา c/a ได้ไม่ว่าจะถูกแยกคอลัมน์หรือไม่
 */

const MAX_BIGINT = BigInt("9223372036854775807");

export function buildSubId(clickLogId: bigint, articleId: number | null): string {
  return `c${clickLogId.toString()}-a${articleId ?? 0}`;
}

export interface ParsedSubId {
  clickLogId: bigint | null;
  articleId: number | null;
}

/**
 * ถอดรหัส Sub-ID (ทนต่อรูปแบบที่ Marketplace แปลงมา เช่น "C1523-A1000004", "c1523----a1000004", "c1523,a1000004")
 * คืน null ทั้งคู่ถ้าไม่พบรหัสของเรา
 */
export function parseSubId(raw: string | null | undefined): ParsedSubId {
  if (!raw) return { clickLogId: null, articleId: null };
  const text = raw.trim().toLowerCase();

  const click = /(?:^|[^a-z0-9])c(\d{1,19})(?![0-9])/.exec(text);
  let clickLogId: bigint | null = null;
  if (click?.[1]) {
    const value = BigInt(click[1]);
    if (value > BigInt(0) && value <= MAX_BIGINT) clickLogId = value;
  }

  const article = /(?:^|[^a-z0-9])a(\d{1,10})(?![0-9])/.exec(text);
  let articleId: number | null = null;
  if (article?.[1]) {
    const value = Number(article[1]);
    if (value > 0 && value <= 2_147_483_647) articleId = value;
  }

  return { clickLogId, articleId };
}

/**
 * แนบ Sub-ID ลงใน URL ปลายทางโดยไม่ทำลาย query string เดิม (ใช้ URLSearchParams.set — คงพารามิเตอร์อื่นและ hash)
 * - SHOPEE: sub_id
 * - LAZADA: aff_sub (Sub-ID เต็ม) + aff_sub2 (บทความ)
 * - อื่น ๆ (TikTok Shop, Amazon, ร้านทางการ, OTHER): sub_id + utm_content
 * URL ที่ parse ไม่ได้ หรือไม่ใช่ http(s) → คืนค่าเดิม (ห้ามทำให้ redirect พัง)
 */
export function appendAffiliateSubId(
  url: string,
  platform: Platform,
  clickLogId: bigint | null,
  articleId: number | null,
): string {
  if (clickLogId === null) return url;

  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return url;
  }
  if (target.protocol !== "https:" && target.protocol !== "http:") return url;

  const subId = buildSubId(clickLogId, articleId);
  switch (platform) {
    case "SHOPEE":
      target.searchParams.set("sub_id", subId);
      break;
    case "LAZADA":
      target.searchParams.set("aff_sub", subId);
      target.searchParams.set("aff_sub2", `a${articleId ?? 0}`);
      break;
    default:
      target.searchParams.set("sub_id", subId);
      target.searchParams.set("utm_content", subId);
      break;
  }
  return target.toString();
}
