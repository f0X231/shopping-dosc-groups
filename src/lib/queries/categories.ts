import "server-only";
import { cache } from "react";
import { CACHE_TAGS, cachedQuery } from "@/lib/data-cache";
import { prisma } from "@/lib/prisma";

const categorySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  seoTitle: true,
  seoDescription: true,
} as const;

// 12 หมวดคงที่ (seed จาก constants) — cache 1 วัน; หน้า /shopping/[category] และ catalog ไม่ต้อง query ทุก request
const CATEGORY_CACHE = { tags: [CACHE_TAGS.categories], revalidate: 86_400 } as const;

export const getCategoryBySlug = cache(
  cachedQuery(
    async (slug: string) => prisma.category.findUnique({ where: { slug }, select: categorySelect }),
    "category-by-slug",
    CATEGORY_CACHE,
  ),
);

export const getAllCategories = cache(
  cachedQuery(
    async () => prisma.category.findMany({ select: categorySelect, orderBy: { sortOrder: "asc" } }),
    "all-categories",
    CATEGORY_CACHE,
  ),
);
