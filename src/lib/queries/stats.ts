import "server-only";
import { prisma } from "@/lib/prisma";

const DAY_MS = 86_400_000;

/** สถิติภาพรวมของ dashboard — aggregate ใน DB ทั้งหมด ไม่ดึง ClickLog มานับใน JS */
export async function getDashboardStats() {
  const now = Date.now();
  const since7d = new Date(now - 7 * DAY_MS);
  const nextWeek = new Date(now + 7 * DAY_MS);

  const [
    articleTotal,
    articlePublished,
    views,
    clickTotal,
    click7d,
    productActive,
    topProducts,
    topArticles,
    expiringCoupons,
  ] = await Promise.all([
    prisma.article.count(),
    prisma.article.count({ where: { published: true } }),
    prisma.article.aggregate({ _sum: { viewCount: true } }),
    prisma.clickLog.count(),
    prisma.clickLog.count({ where: { createdAt: { gte: since7d } } }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.findMany({
      select: { id: true, name: true, clickCount: true, platform: true, brand: { select: { name: true } } },
      orderBy: [{ clickCount: "desc" }, { id: "asc" }],
      take: 5,
    }),
    prisma.article.findMany({
      select: {
        id: true,
        title: true,
        viewCount: true,
        published: true,
        category: { select: { slug: true } },
        _count: { select: { clickLogs: true } },
      },
      orderBy: [{ viewCount: "desc" }, { id: "asc" }],
      take: 5,
    }),
    prisma.coupon.findMany({
      where: { isActive: true, expiresAt: { gt: new Date(now), lte: nextWeek } },
      select: { id: true, code: true, title: true, expiresAt: true },
      orderBy: { expiresAt: "asc" },
      take: 5,
    }),
  ]);

  return {
    articleTotal,
    articlePublished,
    viewTotal: views._sum.viewCount ?? 0,
    clickTotal,
    click7d,
    productActive,
    topProducts,
    topArticles,
    expiringCoupons,
  };
}
