import "server-only";
import { cache } from "react";
import type { Platform, Prisma } from "@/generated/prisma/client";
import { type Paginated, toPaginated } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";

/** offer ที่เปิดอยู่ เรียงถูก → แพง (ตัวแรก = ราคาเริ่มต้น) */
const activeOffersSelect = {
  where: { isActive: true },
  orderBy: [{ price: "asc" }, { id: "asc" }],
  select: { id: true, platform: true, storeName: true, price: true, originalPrice: true },
} satisfies Prisma.Product$offersArgs;

export const productCardSelect = {
  id: true,
  name: true,
  description: true,
  imageUrl: true,
  price: true,
  originalPrice: true,
  platform: true,
  brand: { select: { name: true, slug: true } },
  category: { select: { slug: true } },
  offers: activeOffersSelect,
} satisfies Prisma.ProductSelect;

type ProductCardRow = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

export interface OfferData {
  id: number;
  platform: Platform;
  storeName: string | null;
  price: string;
  originalPrice: string | null;
}

/** ข้อมูลสินค้าที่ serialize ได้ (Decimal → string) ส่งเข้า client component ได้ */
export interface ProductCardData {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  /** ราคาเริ่มต้น = offer ที่ถูกที่สุด */
  price: string;
  originalPrice: string | null;
  platform: Platform;
  brand: { name: string; slug: string } | null;
  /** ใช้บันทึกความสนใจเมื่อผู้ใช้คลิก (Smart Personalization) */
  category: { slug: string } | null;
  /** offer ที่เปิดอยู่ เรียงจากถูกไปแพง */
  offers: OfferData[];
}

export function toProductCard(row: ProductCardRow): ProductCardData {
  const offers = row.offers.map((o) => ({
    ...o,
    price: o.price.toString(),
    originalPrice: o.originalPrice?.toString() ?? null,
  }));
  const best = offers[0];
  return {
    ...row,
    // ใช้ offer จริงก่อน (ค่าสรุปใน products อาจตามหลังถ้ามีคนแก้ DB ตรง)
    price: best?.price ?? row.price.toString(),
    originalPrice: best ? best.originalPrice : (row.originalPrice?.toString() ?? null),
    platform: best?.platform ?? row.platform,
    offers,
  };
}

/** สินค้าที่แสดงหน้าเว็บได้: เปิดใช้งาน และมี offer ที่เปิดอยู่อย่างน้อย 1 ร้าน */
export const sellableProductWhere = { isActive: true, offers: { some: { isActive: true } } } satisfies Prisma.ProductWhereInput;

/** ดึงสินค้าตาม id (ใช้กับ node affiliateProduct ใน Tiptap JSON) */
export async function getProductsByIds(ids: readonly number[]): Promise<Map<number, ProductCardData>> {
  if (ids.length === 0) return new Map();
  const rows = await prisma.product.findMany({
    where: { id: { in: [...ids] }, ...sellableProductWhere },
    select: productCardSelect,
  });
  return new Map(rows.map((row) => [row.id, toProductCard(row)]));
}

export const getProductById = cache(async (id: number): Promise<ProductCardData | null> => {
  const row = await prisma.product.findFirst({ where: { id, ...sellableProductWhere }, select: productCardSelect });
  return row ? toProductCard(row) : null;
});

// ---------------------------------------------------------------------------
//  Catalog (/shopping/products)
// ---------------------------------------------------------------------------

export const CATALOG_SORTS = {
  recommended: "แนะนำ",
  price_asc: "ราคาต่ำ → สูง",
  price_desc: "ราคาสูง → ต่ำ",
  popular: "ยอดนิยม",
} as const;
export type CatalogSort = keyof typeof CATALOG_SORTS;

export const CATALOG_PAGE_SIZE = 24;

export interface CatalogFilters {
  categorySlug?: string;
  brandSlug?: string;
  platform?: Platform;
  minPrice?: number;
  maxPrice?: number;
  sort: CatalogSort;
  page: number;
}

const CATALOG_ORDER: Record<CatalogSort, Prisma.ProductOrderByWithRelationInput[]> = {
  // แนะนำ = ถูกรีวิวในบทความเยอะ แล้วคนคลิกเยอะ
  recommended: [{ articles: { _count: "desc" } }, { clickCount: "desc" }, { id: "desc" }],
  price_asc: [{ price: "asc" }, { id: "asc" }],
  price_desc: [{ price: "desc" }, { id: "asc" }],
  popular: [{ clickCount: "desc" }, { id: "desc" }],
};

/**
 * กรอง/เรียงบน server ทั้งหมด
 * ช่วงราคาเทียบกับ "ราคาเริ่มต้น" (offer ที่ถูกที่สุด) — ใช้ index products(is_active, price)
 */
export const getCatalogProducts = cache(async (filters: CatalogFilters): Promise<Paginated<ProductCardData>> => {
  const where: Prisma.ProductWhereInput = {
    isActive: true,
    offers: { some: { isActive: true, ...(filters.platform ? { platform: filters.platform } : {}) } },
    ...(filters.categorySlug ? { category: { slug: filters.categorySlug } } : {}),
    ...(filters.brandSlug ? { brand: { slug: filters.brandSlug } } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? { price: { ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}), ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}) } }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      select: productCardSelect,
      orderBy: CATALOG_ORDER[filters.sort],
      skip: (filters.page - 1) * CATALOG_PAGE_SIZE,
      take: CATALOG_PAGE_SIZE,
    }),
    prisma.product.count({ where }),
  ]);
  return toPaginated(rows.map(toProductCard), total, filters.page, CATALOG_PAGE_SIZE);
});
