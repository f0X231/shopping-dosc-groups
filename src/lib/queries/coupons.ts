import "server-only";
import { cache } from "react";
import type { DiscountType, Platform } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export interface CouponData {
  id: number;
  code: string;
  title: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: string | null;
  minSpend: string | null;
  maxDiscount: string | null;
  platform: Platform;
  url: string | null;
  expiresAt: Date;
  brand: { name: string; slug: string } | null;
}

/** คูปองที่ใช้ได้ตอนนี้: isActive, เริ่มแล้ว (หรือไม่ระบุวันเริ่ม) และยังไม่หมดอายุ */
export const getActiveCoupons = cache(async (brandId?: number): Promise<CouponData[]> => {
  const now = new Date();
  const rows = await prisma.coupon.findMany({
    where: {
      isActive: true,
      expiresAt: { gt: now },
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      ...(brandId ? { brandId } : {}),
    },
    select: {
      id: true,
      code: true,
      title: true,
      description: true,
      discountType: true,
      discountValue: true,
      minSpend: true,
      maxDiscount: true,
      platform: true,
      url: true,
      expiresAt: true,
      brand: { select: { name: true, slug: true } },
    },
    orderBy: { expiresAt: "asc" },
  });

  return rows.map((c) => ({
    ...c,
    discountValue: c.discountValue?.toString() ?? null,
    minSpend: c.minSpend?.toString() ?? null,
    maxDiscount: c.maxDiscount?.toString() ?? null,
  }));
});
