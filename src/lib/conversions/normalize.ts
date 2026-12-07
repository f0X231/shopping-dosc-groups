import type { ConversionStatus, Platform } from "@/generated/prisma/enums";

/**
 * แปลงค่าดิบจาก CSV / Webhook ของแต่ละ Marketplace ให้เป็นรูปแบบเดียวกัน
 * ทุกฟังก์ชันคืน null เมื่อแปลงไม่ได้ (ผู้เรียกตัดสินใจเองว่าจะเป็น error ของแถวนั้นหรือไม่)
 */

/** ตัดช่องว่าง / ขีด / ขีดล่าง ทำเป็นตัวพิมพ์เล็ก — ใช้เทียบชื่อคอลัมน์และค่า enum */
export function normalizeKey(value: string): string {
  return value
    .normalize("NFC")
    .replace(/^﻿/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_\-./()]+/g, "");
}

// ---------------------------------------------------------------------------
//  CSV / Formula Injection
// ---------------------------------------------------------------------------

/**
 * เลขออเดอร์ต้องขึ้นต้นด้วยตัวอักษรหรือตัวเลข และไม่มีอักขระควบคุม
 * (กันค่าแบบ "=HYPERLINK(...)" / "+cmd|..." ที่จะกลายเป็นสูตรเมื่อมีคน export ไปเปิดใน Excel)
 */
export const ORDER_ID_PATTERN = /^[\p{L}\p{N}][^\p{Cc}]*$/u;

const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^[+-]?\d+(?:\.\d+)?$/;

/**
 * ทำให้ข้อความที่ขึ้นต้นด้วย = + - @ (tab, CR) ไม่ถูกตีความเป็นสูตร — เติม ' ด้านหน้า (OWASP CSV Injection)
 * ตัวเลขล้วน (เช่น "-12.50") คงไว้ตามเดิม
 */
export function neutralizeFormula(value: string): string {
  return FORMULA_PREFIX.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value;
}

const STATUS_ALIASES: Record<ConversionStatus, readonly string[]> = {
  PENDING: [
    "pending", "unpaid", "ordered", "processing", "inprogress", "inreview", "review", "tobevalidated",
    "awaiting", "waiting", "open", "shipped", "delivered", "placed",
    "รอดำเนินการ", "รอตรวจสอบ", "รอยืนยัน", "อยู่ระหว่างดำเนินการ", "รอชำระ",
  ],
  APPROVED: [
    "approved", "completed", "complete", "validated", "valid", "paid", "settled", "confirmed", "success", "successful",
    "อนุมัติ", "อนุมัติแล้ว", "สำเร็จ", "เสร็จสมบูรณ์", "ชำระแล้ว", "ยืนยันแล้ว",
  ],
  REJECTED: [
    "rejected", "cancelled", "canceled", "cancel", "invalid", "refunded", "returned", "failed", "declined", "void",
    "ยกเลิก", "ยกเลิกแล้ว", "ปฏิเสธ", "ไม่อนุมัติ", "คืนสินค้า", "คืนเงิน", "ไม่ผ่าน",
  ],
};

const STATUS_LOOKUP = new Map<string, ConversionStatus>(
  (Object.entries(STATUS_ALIASES) as Array<[ConversionStatus, readonly string[]]>).flatMap(([status, aliases]) =>
    aliases.map((alias) => [normalizeKey(alias), status] as const),
  ),
);

export function normalizeStatus(raw: unknown): ConversionStatus | null {
  if (typeof raw !== "string") return null;
  return STATUS_LOOKUP.get(normalizeKey(raw)) ?? null;
}

const PLATFORM_ALIASES: Record<Platform, readonly string[]> = {
  SHOPEE: ["shopee", "shopeeaffiliate", "ช้อปปี้"],
  LAZADA: ["lazada", "lazadaaffiliate", "ลาซาด้า"],
  TIKTOK_SHOP: ["tiktok", "tiktokshop", "tiktokaffiliate", "ติ๊กต็อก"],
  AMAZON: ["amazon"],
  OFFICIAL_STORE: ["officialstore", "official", "ร้านค้าทางการ"],
  OTHER: ["other", "อื่นๆ"],
};

const PLATFORM_LOOKUP = new Map<string, Platform>(
  (Object.entries(PLATFORM_ALIASES) as Array<[Platform, readonly string[]]>).flatMap(([platform, aliases]) =>
    aliases.map((alias) => [normalizeKey(alias), platform] as const),
  ),
);

export function normalizePlatform(raw: unknown): Platform | null {
  if (typeof raw !== "string") return null;
  return PLATFORM_LOOKUP.get(normalizeKey(raw)) ?? null;
}

const MAX_MONEY = 9_999_999_999.99; // Decimal(12, 2)

/** "฿1,234.50" / "1234.5 THB" / 1234.5 → "1234.50" (string เพื่อส่งเข้า Decimal โดยไม่เสียความแม่นยำ) */
export function parseMoney(raw: unknown): string | null {
  let text: string;
  if (typeof raw === "number") text = String(raw);
  else if (typeof raw === "string") text = raw.replace(/[฿,\s]|thb|บาท/gi, "");
  else return null;
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0 || value > MAX_MONEY) return null;
  return value.toFixed(2);
}

/**
 * วันเวลาจากรายงาน Marketplace — เวลาที่ไม่ระบุ timezone ถือเป็นเวลาไทย (UTC+7)
 * รองรับ: ISO 8601, "YYYY-MM-DD HH:mm[:ss]", "DD/MM/YYYY[ HH:mm[:ss]]", ปี พ.ศ. (> 2400), epoch วินาที/มิลลิวินาที
 */
export function parseDateTime(raw: unknown): Date | null {
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
  if (typeof raw === "number") return fromEpoch(raw);
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (!text) return null;
  if (/^\d{10}(\d{3})?$/.test(text)) return fromEpoch(Number(text));

  // ISO ที่มี timezone ชัดเจน
  if (/^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$/i.test(text)) return validDate(new Date(text));

  const ymd = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(.*)$/.exec(text);
  const dmy = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(.*)$/.exec(text);
  const parts = ymd
    ? { y: ymd[1], mo: ymd[2], d: ymd[3], rest: ymd[4] }
    : dmy
      ? { y: dmy[3], mo: dmy[2], d: dmy[1], rest: dmy[4] }
      : null;
  if (!parts) return null;
  let y = Number(parts.y);
  const mo = Number(parts.mo);
  const d = Number(parts.d);
  const rest = parts.rest ?? "";

  if (y > 2400) y -= 543; // พ.ศ. → ค.ศ.
  const time = /^(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?\s*$/i.exec(rest);
  if (!time) return null;
  const [h, mi, s] = [Number(time[1] ?? 0), Number(time[2] ?? 0), Number(time[3] ?? 0)];
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;

  const pad = (n: number, len = 2) => String(n).padStart(len, "0");
  return validDate(new Date(`${pad(y, 4)}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(mi)}:${pad(s)}+07:00`));
}

function fromEpoch(value: number): Date | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  return validDate(new Date(value < 1e12 ? value * 1000 : value));
}

function validDate(date: Date): Date | null {
  const time = date.getTime();
  // กันค่าเพี้ยน: ต้องอยู่ระหว่างปี 2015 ถึง 2 วันข้างหน้า
  if (Number.isNaN(time) || time < Date.UTC(2015, 0, 1) || time > Date.now() + 2 * 86_400_000) return null;
  return date;
}
