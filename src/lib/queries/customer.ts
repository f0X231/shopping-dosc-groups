import "server-only";
import { CACHE_TAGS, cachedQuery } from "@/lib/data-cache";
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

/** โปรไฟล์ของลูกค้าเอง — ไม่คืน passwordHash/googleId ออกจากชั้น query (คืนแค่ boolean ที่หน้าใช้) */
export async function getCustomerProfile(customerId: number) {
  const row = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { id: true, email: true, name: true, phone: true, avatarUrl: true, isSubscribed: true, passwordHash: true, googleId: true, createdAt: true },
  });
  if (!row) return null;
  const { passwordHash, googleId, ...profile } = row;
  return { ...profile, hasPassword: passwordHash !== null, hasGoogle: googleId !== null };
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
async function loadRecommendations(categorySlugs: string[]): Promise<Recommendations> {
  const limits = { articles: 6, products: 4 };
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
  // การ์ดสินค้าในส่วนนี้ไม่แสดงรายละเอียด — ไม่ส่ง description (Text ยาว) ไปกับ JSON/RSC payload ของ client component
  return {
    articles: sorted.slice(0, limits.articles),
    products: products.map((p) => ({ ...toProductCard(p), description: null })),
  };
}

/**
 * key = ชุดหมวด (validate แล้วกับ 12 หมวด, ≤ 3 หมวด → จำนวน entry จำกัด) — ไม่ขึ้นกับตัวบุคคล
 * cache ฝั่ง server ด้วย เพราะ shared host มักไม่มี CDN หน้า /api/recommendations
 */
export const getRecommendations = cachedQuery(loadRecommendations, "recommendations", {
  tags: [CACHE_TAGS.articles, CACHE_TAGS.products],
  revalidate: 300,
});
