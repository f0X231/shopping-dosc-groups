import type { ArticleType, ConversionStatus, DiscountType, Platform } from "@/generated/prisma/client";

export const ARTICLE_TYPE_LABEL: Record<ArticleType, string> = {
  REVIEW: "รีวิว",
  PROMOTION: "โปรโมชั่น",
  GUIDE: "แนะนำ",
};

export const PLATFORM_LABEL: Record<Platform, string> = {
  SHOPEE: "Shopee",
  LAZADA: "Lazada",
  TIKTOK_SHOP: "TikTok Shop",
  AMAZON: "Amazon",
  OFFICIAL_STORE: "ร้านค้าทางการ",
  OTHER: "ร้านค้าออนไลน์",
};

/** สีป้ายแพลตฟอร์ม (Tailwind classes) */
export const PLATFORM_BADGE_CLASS: Record<Platform, string> = {
  SHOPEE: "bg-orange-50 text-orange-700 ring-orange-200",
  LAZADA: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  TIKTOK_SHOP: "bg-zinc-100 text-zinc-800 ring-zinc-300",
  AMAZON: "bg-amber-50 text-amber-800 ring-amber-200",
  OFFICIAL_STORE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  OTHER: "bg-muted text-muted-foreground ring-border",
};

export const CONVERSION_STATUS_LABEL: Record<ConversionStatus, string> = {
  PENDING: "รอยืนยัน",
  APPROVED: "อนุมัติแล้ว",
  REJECTED: "ยกเลิก/ปฏิเสธ",
};

export const DISCOUNT_TYPE_LABEL: Record<DiscountType, string> = {
  PERCENT: "ลดเปอร์เซ็นต์",
  FIXED_AMOUNT: "ลดเป็นบาท",
  FREE_SHIPPING: "ส่งฟรี",
};

/** เมนูหลักของ Navbar */
export const MAIN_NAV = [
  { href: "/shopping", label: "หน้าแรก" },
  { href: "/shopping/products", label: "รวมสินค้า" },
  { href: "/shopping/all-latest", label: "บทความล่าสุด" },
  { href: "/shopping/reviews", label: "รีวิว" },
  { href: "/shopping/promotion", label: "โปรโมชั่น" },
  { href: "/shopping/coupon", label: "คูปอง" },
  { href: "/shopping/mall", label: "แบรนด์ดัง" },
] as const;
