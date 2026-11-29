import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { type ArticleCardData, articleCardSelect } from "@/lib/queries/articles";
import { type ProductCardData, productCardSelect, sellableProductWhere, toProductCard } from "@/lib/queries/products";

export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_LENGTH = 100;

/** trim + NFC + ยุบช่องว่าง — คืน null ถ้าสั้นเกินไป */
export function normalizeSearchQuery(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const q = raw.normalize("NFC").replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX_LENGTH);
  return q.length >= SEARCH_MIN_LENGTH ? q : null;
}

/**
 * ค้นหาด้วย ILIKE (Prisma contains + insensitive) — พอสำหรับข้อมูลหลักพันถึงหมื่นรายการ
 * ถ้าข้อมูลโตมากให้เพิ่ม pg_trgm index หรือ full-text search (ดู PROGRESS.md)
 */
export const searchProducts = cache(async (q: string, limit: number): Promise<ProductCardData[]> => {
  const where: Prisma.ProductWhereInput = {
    ...sellableProductWhere,
    OR: [
      { name: { contains: q, mode: "insensitive" } },
      { brand: { name: { contains: q, mode: "insensitive" } } },
      // ชื่อสินค้ามักเป็นภาษาอังกฤษ แต่คำค้นภาษาไทย (เช่น "กันแดด") อยู่ในรายละเอียด
      { description: { contains: q, mode: "insensitive" } },
      { sku: { contains: q, mode: "insensitive" } },
    ],
  };
  const rows = await prisma.product.findMany({
    where,
    select: productCardSelect,
    orderBy: [{ clickCount: "desc" }, { id: "desc" }],
    take: limit,
  });
  return rows.map(toProductCard);
});

export const searchArticles = cache(async (q: string, limit: number): Promise<ArticleCardData[]> =>
  prisma.article.findMany({
    where: {
      published: true,
      publishedAt: { lte: new Date() },
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { excerpt: { contains: q, mode: "insensitive" } },
        { tags: { some: { tag: { name: { contains: q, mode: "insensitive" } } } } },
      ],
    },
    select: articleCardSelect,
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: limit,
  }),
);
