import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { CACHE_TAGS, cachedQuery } from "@/lib/data-cache";
import { prisma } from "@/lib/prisma";
import { type ProductCardData, productCardSelect, sellableProductWhere, toProductCard } from "@/lib/queries/products";

export const brandCardSelect = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  description: true,
  _count: { select: { products: { where: { isActive: true } } } },
} satisfies Prisma.BrandSelect;

export type BrandCardData = Prisma.BrandGetPayload<{ select: typeof brandCardSelect }>;

// จำนวนสินค้าในการ์ดแบรนด์ขึ้นกับสินค้า → ผูกทั้ง brands และ products
const BRAND_CACHE = { tags: [CACHE_TAGS.brands, CACHE_TAGS.products], revalidate: 3600 } as const;

/** ทุกแบรนด์ (หน้า Mall + ตัวกรองของ catalog ที่เป็น dynamic) */
export const getAllBrands = cache(
  cachedQuery(
    async (): Promise<BrandCardData[]> =>
      prisma.brand.findMany({ select: brandCardSelect, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
    "all-brands",
    BRAND_CACHE,
  ),
);

/** แบรนด์ดังสำหรับหน้าแรก */
export const getFeaturedBrands = cache(
  cachedQuery(
    async (limit: number = 12): Promise<BrandCardData[]> =>
      prisma.brand.findMany({
        where: { isFeatured: true },
        select: brandCardSelect,
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: limit,
      }),
    "featured-brands",
    BRAND_CACHE,
  ),
);

export interface BrandDetail {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  description: string | null;
  websiteUrl: string | null;
  updatedAt: Date;
  products: ProductCardData[];
}

/** รายละเอียดแบรนด์ + สินค้าที่ active (บทความดึงแยกด้วย getArticlesByBrand) */
export const getBrandBySlug = cache(async (slug: string): Promise<BrandDetail | null> => {
  const row = await prisma.brand.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      bannerUrl: true,
      description: true,
      websiteUrl: true,
      updatedAt: true,
      products: {
        where: sellableProductWhere,
        select: productCardSelect,
        orderBy: [{ clickCount: "desc" }, { id: "desc" }],
        take: 24,
      },
    },
  });
  if (!row) return null;
  return { ...row, products: row.products.map(toProductCard) };
});
