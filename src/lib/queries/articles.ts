import "server-only";
import { cache } from "react";
import type { ArticleType, Prisma } from "@/generated/prisma/client";
import { CACHE_TAGS, cachedQuery } from "@/lib/data-cache";
import { prisma } from "@/lib/prisma";
import { PAGE_SIZE, type Paginated, toPaginated } from "@/lib/pagination";
import { type ProductCardData, productCardSelect, sellableProductWhere, toProductCard } from "@/lib/queries/products";

/** ฟิลด์สำหรับการ์ดบทความ — ไม่ดึง content (JSON ใหญ่) */
export const articleCardSelect = {
  id: true,
  title: true,
  excerpt: true,
  coverImage: true,
  coverImageAlt: true,
  type: true,
  publishedAt: true,
  viewCount: true,
  category: { select: { slug: true, name: true } },
} satisfies Prisma.ArticleSelect;

export type ArticleCardData = Prisma.ArticleGetPayload<{ select: typeof articleCardSelect }>;

function publishedWhere(): Prisma.ArticleWhereInput {
  return { published: true, publishedAt: { lte: new Date() } };
}

const latestOrder = [{ publishedAt: "desc" }, { id: "desc" }] satisfies Prisma.ArticleOrderByWithRelationInput[];

async function paginateArticles(
  where: Prisma.ArticleWhereInput,
  page: number,
  pageSize: number,
): Promise<Paginated<ArticleCardData>> {
  const fullWhere: Prisma.ArticleWhereInput = { AND: [publishedWhere(), where] };
  const [items, total] = await prisma.$transaction([
    prisma.article.findMany({
      where: fullWhere,
      select: articleCardSelect,
      orderBy: latestOrder,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.article.count({ where: fullWhere }),
  ]);
  return toPaginated(items, total, page, pageSize);
}

// ---------------------------------------------------------------------------
//  Lists
// ---------------------------------------------------------------------------

/** ฮิตติดเทรนด์ — บทความที่บรรณาธิการปักหมุด (isFeatured) */
// revalidate 300 วิ = เพดานสำหรับยอดวิวและบทความที่ตั้งเวลาเผยแพร่ (แก้ใน CMS → invalidate ทันที)
const ARTICLE_LIST_CACHE = { tags: [CACHE_TAGS.articles], revalidate: 300 } as const;

export const getFeaturedArticles = cache(
  cachedQuery(
    async (limit: number = 5): Promise<ArticleCardData[]> =>
      prisma.article.findMany({
        where: { ...publishedWhere(), isFeatured: true },
        select: articleCardSelect,
        orderBy: latestOrder,
        take: limit,
      }),
    "featured-articles",
    ARTICLE_LIST_CACHE,
  ),
);

/** ยอดนิยม — เรียงตามยอดวิว */
export const getPopularArticles = cache(
  cachedQuery(
    async (limit: number = 6): Promise<ArticleCardData[]> =>
      prisma.article.findMany({
        where: publishedWhere(),
        select: articleCardSelect,
        orderBy: [{ viewCount: "desc" }, { publishedAt: "desc" }],
        take: limit,
      }),
    "popular-articles",
    ARTICLE_LIST_CACHE,
  ),
);

export const getLatestArticles = cache(
  async (page = 1, type?: ArticleType, pageSize = PAGE_SIZE): Promise<Paginated<ArticleCardData>> =>
    paginateArticles(type ? { type } : {}, page, pageSize),
);

export const getArticlesByCategory = cache(
  async (categorySlug: string, page = 1, pageSize = PAGE_SIZE): Promise<Paginated<ArticleCardData>> =>
    paginateArticles({ category: { slug: categorySlug } }, page, pageSize),
);

export const getArticlesByTag = cache(
  async (tagId: number, page = 1, pageSize = PAGE_SIZE): Promise<Paginated<ArticleCardData>> =>
    paginateArticles({ tags: { some: { tagId } } }, page, pageSize),
);

export const getArticlesByBrand = cache(async (brandId: number, limit = 8): Promise<ArticleCardData[]> =>
  prisma.article.findMany({
    where: { ...publishedWhere(), brandId },
    select: articleCardSelect,
    orderBy: latestOrder,
    take: limit,
  }),
);

export const getRelatedArticles = cache(
  async (categoryId: number, excludeId: number, limit = 4): Promise<ArticleCardData[]> =>
    prisma.article.findMany({
      where: { ...publishedWhere(), categoryId, id: { not: excludeId } },
      select: articleCardSelect,
      orderBy: latestOrder,
      take: limit,
    }),
);

// ---------------------------------------------------------------------------
//  Single article
// ---------------------------------------------------------------------------

const articleDetailSelect = {
  id: true,
  title: true,
  excerpt: true,
  content: true,
  coverImage: true,
  coverImageAlt: true,
  type: true,
  publishedAt: true,
  updatedAt: true,
  seoTitle: true,
  seoDescription: true,
  authorName: true,
  category: { select: { id: true, slug: true, name: true } },
  brand: { select: { name: true, slug: true } },
  tags: { select: { tag: { select: { name: true, slug: true } } } },
  products: {
    where: { product: sellableProductWhere },
    orderBy: { sortOrder: "asc" },
    select: { sortOrder: true, highlight: true, note: true, product: { select: productCardSelect } },
  },
} satisfies Prisma.ArticleSelect;

export interface ArticleProductEntry {
  rank: number;
  highlight: string | null;
  note: string | null;
  product: ProductCardData;
}

export interface ArticleDetail
  extends Omit<Prisma.ArticleGetPayload<{ select: typeof articleDetailSelect }>, "tags" | "products"> {
  tags: { name: string; slug: string }[];
  products: ArticleProductEntry[];
}

/** บทความรายชิ้น (เฉพาะที่ publish แล้ว) — cache() ให้ generateMetadata กับ page ใช้ query เดียวกัน */
export const getArticleById = cache(async (id: number): Promise<ArticleDetail | null> => {
  const row = await prisma.article.findFirst({
    where: { id, ...publishedWhere() },
    select: articleDetailSelect,
  });
  if (!row) return null;

  return {
    ...row,
    tags: row.tags.map((t) => t.tag),
    products: row.products.map((p, index) => ({
      rank: index + 1,
      highlight: p.highlight,
      note: p.note,
      product: toProductCard(p.product),
    })),
  };
});
