import "server-only";
import { prisma } from "@/lib/prisma";
import { type ArticleCardData, articleCardSelect } from "@/lib/queries/articles";
import { type ProductCardData, productCardSelect, sellableProductWhere, toProductCard } from "@/lib/queries/products";

/** ข้อมูลที่ client ใช้เติม localStorage (Cold-start hydration) */
export interface CustomerPreferencesPayload {
  customerId: number;
  interests: Array<{ slug: string; score: number; isSelected: boolean }>;
  wishlist: number[];
  followedTags: Array<{ id: number; slug: string; name: string }>;
}

export async function getCustomerPreferences(customerId: number): Promise<CustomerPreferencesPayload> {
  const [interests, wishlist, follows] = await Promise.all([
    prisma.customerInterest.findMany({
      where: { customerId },
      select: { score: true, isSelected: true, category: { select: { slug: true } } },
      orderBy: [{ isSelected: "desc" }, { score: "desc" }],
    }),
    prisma.customerWishlist.findMany({ where: { customerId }, select: { productId: true }, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.customerTagFollow.findMany({
      where: { customerId },
      select: { tag: { select: { id: true, slug: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return {
    customerId,
    interests: interests.map((i) => ({ slug: i.category.slug, score: i.score, isSelected: i.isSelected })),
    wishlist: wishlist.map((w) => w.productId),
    followedTags: follows.map((f) => f.tag),
  };
}

export async function getCustomerProfile(customerId: number) {
  return prisma.customer.findUnique({
    where: { id: customerId },
    select: { id: true, email: true, name: true, phone: true, avatarUrl: true, isSubscribed: true, passwordHash: true, googleId: true, createdAt: true },
  });
}

/** สินค้าที่บันทึกไว้ (เฉพาะที่ยังขายอยู่) เรียงล่าสุดก่อน */
export async function getWishlistProducts(customerId: number): Promise<ProductCardData[]> {
  const rows = await prisma.customerWishlist.findMany({
    where: { customerId, product: sellableProductWhere },
    select: { product: { select: productCardSelect } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return rows.map((r) => toProductCard(r.product));
}

export async function countUnavailableWishlist(customerId: number): Promise<number> {
  return prisma.customerWishlist.count({ where: { customerId, product: { NOT: sellableProductWhere } } });
}

// ---------------------------------------------------------------------------
//  Recommendations (ไม่ขึ้นกับตัวบุคคล → cache ได้ตาม query)
// ---------------------------------------------------------------------------

export interface Recommendations {
  articles: ArticleCardData[];
  products: ProductCardData[];
}

/** บทความ + สินค้าจากหมวดที่สนใจ (ลำดับหมวด = ลำดับความสนใจ) — ไม่มีหมวด = ยอดนิยม */
export async function getRecommendations(categorySlugs: string[], limits = { articles: 6, products: 4 }): Promise<Recommendations> {
  const published = { published: true, publishedAt: { lte: new Date() } };
  const byCategory = categorySlugs.length > 0 ? { category: { slug: { in: categorySlugs } } } : {};

  const [articles, products] = await Promise.all([
    prisma.article.findMany({
      where: { ...published, ...byCategory },
      select: articleCardSelect,
      orderBy: categorySlugs.length > 0 ? [{ publishedAt: "desc" }] : [{ viewCount: "desc" }, { publishedAt: "desc" }],
      take: limits.articles * 2,
    }),
    prisma.product.findMany({
      where: { ...sellableProductWhere, ...byCategory },
      select: productCardSelect,
      orderBy: [{ clickCount: "desc" }, { id: "desc" }],
      take: limits.products,
    }),
  ]);

  // จัดลำดับให้หมวดที่สนใจที่สุดขึ้นก่อน (คงความใหม่ภายในหมวด)
  const rank = new Map(categorySlugs.map((slug, i) => [slug, i]));
  const sorted = categorySlugs.length > 0
    ? [...articles].sort((a, b) => (rank.get(a.category.slug) ?? 99) - (rank.get(b.category.slug) ?? 99))
    : articles;
  return { articles: sorted.slice(0, limits.articles), products: products.map(toProductCard) };
}
