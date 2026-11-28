import "server-only";
import { cache } from "react";
import type { Platform, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const productCardSelect = {
  id: true,
  name: true,
  description: true,
  imageUrl: true,
  price: true,
  originalPrice: true,
  platform: true,
  brand: { select: { name: true, slug: true } },
} satisfies Prisma.ProductSelect;

type ProductCardRow = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

/** ข้อมูลสินค้าที่ serialize ได้ (Decimal → string) ส่งเข้า client component ได้ */
export interface ProductCardData {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  originalPrice: string | null;
  platform: Platform;
  brand: { name: string; slug: string } | null;
}

export function toProductCard(row: ProductCardRow): ProductCardData {
  return {
    ...row,
    price: row.price.toString(),
    originalPrice: row.originalPrice?.toString() ?? null,
  };
}

/** ดึงสินค้าที่ยัง active ตาม id (ใช้กับ node affiliateProduct ใน Tiptap JSON) */
export async function getProductsByIds(ids: readonly number[]): Promise<Map<number, ProductCardData>> {
  if (ids.length === 0) return new Map();
  const rows = await prisma.product.findMany({
    where: { id: { in: [...ids] }, isActive: true },
    select: productCardSelect,
  });
  return new Map(rows.map((row) => [row.id, toProductCard(row)]));
}

export const getProductById = cache(async (id: number): Promise<ProductCardData | null> => {
  const row = await prisma.product.findFirst({
    where: { id, isActive: true },
    select: productCardSelect,
  });
  return row ? toProductCard(row) : null;
});
