import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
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

export const getAllBrands = cache(async (): Promise<BrandCardData[]> =>
  prisma.brand.findMany({ select: brandCardSelect, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
);

/** แบรนด์ดังสำหรับหน้าแรก */
export const getFeaturedBrands = cache(async (limit = 12): Promise<BrandCardData[]> =>
  prisma.brand.findMany({
    where: { isFeatured: true },
    select: brandCardSelect,
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    take: limit,
  }),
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
