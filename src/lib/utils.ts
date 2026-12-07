import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** รวม className แบบ shadcn/ui */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const priceFormatter = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
});

/** ฿1,290 — รับ string (จาก Prisma Decimal ที่แปลงแล้ว) หรือ number */
export function formatPrice(value: string | number): string {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? priceFormatter.format(n) : "";
}

/** ส่วนลดเป็น % (ปัดลง) — คืน null ถ้าไม่มีส่วนลด */
export function discountPercent(
  price: string | number,
  originalPrice: string | number | null | undefined,
): number | null {
  if (originalPrice === null || originalPrice === undefined) return null;
  const p = Number(price);
  const o = Number(originalPrice);
  if (!Number.isFinite(p) || !Number.isFinite(o) || o <= 0 || p >= o) return null;
  return Math.floor(((o - p) / o) * 100);
}

const thaiDateFormatter = new Intl.DateTimeFormat("th-TH", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "Asia/Bangkok",
});

/** 26 พ.ย. 2569 */
export function formatThaiDate(date: Date | string): string {
  return thaiDateFormatter.format(typeof date === "string" ? new Date(date) : date);
}

const thaiDateTimeFormatter = new Intl.DateTimeFormat("th-TH", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});

/** 7 ธ.ค. 2569 10:15 */
export function formatThaiDateTime(date: Date | string): string {
  return thaiDateTimeFormatter.format(typeof date === "string" ? new Date(date) : date);
}

const bahtFormatter = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** ฿1,290.50 — ยอดเงินที่ต้องเห็นสตางค์ (ค่าคอมมิชชัน, ยอดขายในหลังบ้าน) */
export function formatBaht(value: string | number): string {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? bahtFormatter.format(n) : "";
}
